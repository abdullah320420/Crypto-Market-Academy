
const DemoTrading = require("../models/DemoTrading");

// Import shared cached market price functions
const {
  getCurrentPrices,
  getFuturesCurrentPrices,
} = require("./marketService");

// Prevent overlapping monitor runs within this server process
let monitorRunning = false;

// Check Futures SL/TP and execute pending Spot/Futures Limit Orders
const monitorFuturesPositions = async () => {
  if (monitorRunning) return;

  monitorRunning = true;

  try {
    // 1. Find accounts requiring market monitoring
    const accounts = await DemoTrading.find({
      $or: [
        { "positions.0": { $exists: true } },
        { "pendingOrders.0": { $exists: true } },
      ],
    });

    if (!accounts.length) return;

    // 2. Identify required market prices
    const needsSpotPrices = accounts.some((account) =>
      account.pendingOrders.some(
        (order) => order.type === "Spot"
      )
    );

    const needsFuturesPrices = accounts.some(
      (account) =>
        account.positions.length > 0 ||
        account.pendingOrders.some(
          (order) => order.type === "Futures"
        )
    );

    // 3. Fetch shared cached prices only when required
    let spotPrices = [];
    let futuresPrices = [];

    const priceRequests = [];

    if (needsSpotPrices) {
      priceRequests.push(
        getCurrentPrices().then((prices) => {
          spotPrices = prices;
        })
      );
    }

    if (needsFuturesPrices) {
      priceRequests.push(
        getFuturesCurrentPrices().then((prices) => {
          futuresPrices = prices;
        })
      );
    }

    await Promise.all(priceRequests);

    // 4. Process each account
    for (const account of accounts) {
      let changed = false;

      // 4A. Automatic Futures Stop Loss / Take Profit
      for (const position of [...account.positions]) {
        const coin = futuresPrices.find(
          (item) =>
            item.symbol === position.symbol.replace("/", "")
        );

        if (!coin) continue;

        const price = Number(coin.price);

        if (!Number.isFinite(price) || price <= 0) continue;

        const stopHit =
          position.stopLoss != null &&
          (position.side === "Long"
            ? price <= position.stopLoss
            : price >= position.stopLoss);

        const targetHit =
          position.takeProfit != null &&
          (position.side === "Long"
            ? price >= position.takeProfit
            : price <= position.takeProfit);

        if (!stopHit && !targetHit) continue;

        const pnl =
          position.side === "Long"
            ? (price - position.entryPrice) * position.quantity
            : (position.entryPrice - price) * position.quantity;

        account.balance += position.margin + pnl;
        account.balance = Math.max(0, account.balance);

        const trade = account.history.find(
          (item) =>
            item.positionId?.toString() === position._id.toString()
        );

        if (trade) {
          trade.exitPrice = price;
          trade.closeValue = price * position.quantity;
          trade.pnl = pnl;
          trade.status = "Closed";
          trade.closeDate = new Date();
        }

        account.positions.pull(position._id);

        changed = true;
      }

      // 4B. Automatic Spot Limit Buy / Sell Orders
      for (const order of [...account.pendingOrders]) {
        if (order.type !== "Spot") continue;

        const coin = spotPrices.find(
          (item) =>
            item.symbol === order.symbol.replace("/", "")
        );

        if (!coin) continue;

        const price = Number(coin.price);

        if (!Number.isFinite(price) || price <= 0) continue;

        const buyTriggered =
          order.side === "BUY" && price <= order.orderPrice;

        const sellTriggered =
          order.side === "SELL" && price >= order.orderPrice;

        if (!buyTriggered && !sellTriggered) continue;

        const executionValue = price * order.quantity;

        let realizedPnl = 0;

        // Execute Spot Limit Buy
        if (buyTriggered) {
          const reservedAmount = order.reservedAmount || 0;

          account.balance += reservedAmount - executionValue;

          let holding = account.holdings.find(
            (item) => item.symbol === order.symbol
          );

          if (holding) {
            const oldValue =
              holding.quantity * holding.averagePrice;

            const newQuantity =
              holding.quantity + order.quantity;

            holding.averagePrice =
              (oldValue + executionValue) / newQuantity;

            holding.quantity = newQuantity;
          } else {
            account.holdings.push({
              symbol: order.symbol,
              quantity: order.quantity,
              averagePrice: price,
              reservedQuantity: 0,
            });
          }
        }

        // Execute Spot Limit Sell
        if (sellTriggered) {
          const holding = account.holdings.find(
            (item) => item.symbol === order.symbol
          );

          if (
            !holding ||
            holding.quantity < order.quantity ||
            (holding.reservedQuantity || 0) < order.quantity
          ) {
            console.error(
              `Limit Sell execution skipped: insufficient reserved coins for ${order.symbol}`
            );

            continue;
          }

          realizedPnl =
            (price - holding.averagePrice) * order.quantity;

          account.balance += executionValue;

          holding.quantity -= order.quantity;

          holding.reservedQuantity = Math.max(
            0,
            holding.reservedQuantity - order.quantity
          );

          if (holding.quantity <= 0.00000001) {
            account.holdings = account.holdings.filter(
              (item) => item.symbol !== order.symbol
            );
          }
        }

        account.history.push({
          symbol: order.symbol,
          type: "Spot",
          side: `Limit ${order.side}`,
          quantity: order.quantity,
          price,
          value: executionValue,
          pnl: realizedPnl,
          date: new Date(),
        });

        account.pendingOrders.pull(order._id);

        changed = true;
      }

      // 4C. Automatic Futures Limit Long / Short
      for (const order of [...account.pendingOrders]) {
        if (order.type !== "Futures") continue;

        const coin = futuresPrices.find(
          (item) =>
            item.symbol === order.symbol.replace("/", "")
        );

        if (!coin) continue;

        const price = Number(coin.price);

        if (!Number.isFinite(price) || price <= 0) continue;

        const longTriggered =
          order.side === "Long" && price <= order.orderPrice;

        const shortTriggered =
          order.side === "Short" && price >= order.orderPrice;

        if (!longTriggered && !shortTriggered) continue;

        if (
          !Number.isFinite(Number(order.reservedAmount)) ||
          order.reservedAmount <= 0 ||
          !Number.isFinite(Number(order.quantity)) ||
          order.quantity <= 0
        ) {
          console.error(
            `Futures Limit execution skipped: invalid order for ${order.symbol}`
          );

          continue;
        }

        account.positions.push({
          symbol: order.symbol,
          side: order.side,
          quantity: order.quantity,
          entryPrice: price,
          leverage: order.leverage,
          marginMode: order.marginMode,
          margin: order.reservedAmount,
          stopLoss: order.stopLoss,
          takeProfit: order.takeProfit,
        });

        const openedPosition =
          account.positions[account.positions.length - 1];

        account.history.push({
          positionId: openedPosition._id,
          symbol: order.symbol,
          type: "Futures",
          side: order.side,
          quantity: order.quantity,
          price,
          entryPrice: price,
          exitPrice: null,
          value: price * order.quantity,
          closeValue: null,
          pnl: 0,
          status: "Open",
          date: new Date(),
          closeDate: null,
        });

        account.pendingOrders.pull(order._id);

        changed = true;
      }

      // 5. Save only updated accounts
      if (changed) {
        await account.save();
      }
    }
  } catch (error) {
    console.error("Futures Monitor Error:", error.message);
  } finally {
    monitorRunning = false;
  }
};

// Start periodic monitoring
const startFuturesMonitor = () => {
  console.log("Futures and Spot Limit Order monitor started");

  setInterval(monitorFuturesPositions, 5000);
};

module.exports = { startFuturesMonitor };
