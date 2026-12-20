
const DemoTrading = require("../models/DemoTrading");

// Import shared and fresh Spot/Futures market price functions
const {
  getCurrentPrices,
  getFreshCurrentPrices,
  getFuturesCurrentPrices,
  getFreshFuturesCurrentPrices,
} = require("../services/marketService");

// Supported coins for the Demo Trading page
const supportedCoins = [
  "BTCUSDT",
  "ETHUSDT",
  "SOLUSDT",
  "BNBUSDT",
  "XRPUSDT",
  "DOGEUSDT",
];

// Get or create the logged-in user's Demo Trading account
const getDemoAccount = async (req, res) => {
  try {
    const account = await DemoTrading.findOne({
      user: req.user._id,
    });

    res.status(200).json({
      success: true,
      data: account,
    });
  } catch (error) {
    console.error("Get Demo Account Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load Demo Trading account",
    });
  }
};

// Get shared cached Spot prices for supported Demo Trading coins
const getDemoMarketPrices = async (req, res) => {
  try {
    const prices = await getCurrentPrices();

    const marketPrices = prices
      .filter((coin) => supportedCoins.includes(coin.symbol))
      .map((coin) => ({
        symbol: coin.symbol.replace("USDT", "/USDT"),
        price: Number(coin.price),
      }));

    res.status(200).json({
      success: true,
      data: marketPrices,
    });
  } catch (error) {
    console.error("Demo Market Prices Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch Demo Trading market prices",
    });
  }
};

// Execute a Spot Buy or Sell trade
const executeSpotTrade = async (req, res) => {
  try {
    const { symbol, side, quantity } = req.body;

    // Validate the trading details
    if (
      !symbol ||
      !["BUY", "SELL"].includes(side) ||
      !Number.isFinite(Number(quantity)) ||
      Number(quantity) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid trading details",
      });
    }

    // Check whether the selected coin is supported
    const binanceSymbol = symbol.replace("/", "");

    if (!supportedCoins.includes(binanceSymbol)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported cryptocurrency",
      });
    }

    // Fetch a fresh Spot market price for trade execution
    const prices = await getFreshCurrentPrices();

    const selectedCoin = prices.find(
      (coin) => coin.symbol === binanceSymbol
    );

    if (!selectedCoin) {
      return res.status(404).json({
        success: false,
        message: "Market price not available",
      });
    }

    const price = Number(selectedCoin.price);

    if (!Number.isFinite(price) || price <= 0) {
      return res.status(500).json({
        success: false,
        message: "Invalid market price received",
      });
    }

    const tradeQuantity = Number(quantity);
    const totalValue = price * tradeQuantity;

    // Find the logged-in user's Demo Trading account
    const account = await DemoTrading.findOne({
      user: req.user._id,
    });

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Demo Trading account not found",
      });
    }

    // Process a Spot Buy order
    if (side === "BUY") {
      if (account.balance < totalValue) {
        return res.status(400).json({
          success: false,
          message: "Insufficient demo balance",
        });
      }

      // Deduct purchase amount from virtual balance
      account.balance -= totalValue;

      // Find existing coin holding
      let holding = account.holdings.find(
        (item) => item.symbol === symbol
      );

      if (holding) {
        // Update average purchase price
        const oldValue = holding.quantity * holding.averagePrice;
        const newQuantity = holding.quantity + tradeQuantity;

        holding.averagePrice =
          (oldValue + totalValue) / newQuantity;

        holding.quantity = newQuantity;
      } else {
        // Create a new coin holding
        account.holdings.push({
          symbol,
          quantity: tradeQuantity,
          averagePrice: price,
        });
      }
    }

    // Process a Spot Sell order
    if (side === "SELL") {
      const holding = account.holdings.find(
        (item) => item.symbol === symbol
      );

      // Calculate available quantity after reserving pending Limit Sell orders
      const availableQuantity = holding
        ? holding.quantity - (holding.reservedQuantity || 0)
        : 0;

      // Prevent selling reserved coins
      if (!holding || availableQuantity < tradeQuantity) {
        return res.status(400).json({
          success: false,
          message: "Insufficient available coin quantity",
        });
      }

      // Calculate profit or loss
      const pnl =
        (price - holding.averagePrice) * tradeQuantity;

      // Add sale amount to virtual balance
      account.balance += totalValue;

      // Reduce owned coin quantity
      holding.quantity -= tradeQuantity;

      // Remove holding if quantity becomes zero
      if (holding.quantity <= 0.00000001) {
        account.holdings = account.holdings.filter(
          (item) => item.symbol !== symbol
        );
      }

      // Save completed trade in history
      account.history.push({
        symbol,
        type: "Spot",
        side: "SELL",
        quantity: tradeQuantity,
        price,
        value: totalValue,
        pnl,
        date: new Date(),
      });
    }

    // Save completed Buy trades in history
    if (side === "BUY") {
      account.history.push({
        symbol,
        type: "Spot",
        side: "BUY",
        quantity: tradeQuantity,
        price,
        value: totalValue,
        pnl: 0,
        date: new Date(),
      });
    }

    await account.save();

    res.status(200).json({
      success: true,
      message: `${side} order executed successfully`,
      data: account,
    });
  } catch (error) {
    console.error("Execute Spot Trade Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to execute Spot trade",
    });
  }
};

// Place a new Spot Limit Buy or Sell order
const placeSpotLimitOrder = async (req, res) => {
  try {
    const { symbol, side, quantity, orderPrice } = req.body;

    // Validate submitted order details
    if (
      !symbol ||
      !["BUY", "SELL"].includes(side) ||
      !Number.isFinite(Number(quantity)) ||
      Number(quantity) <= 0 ||
      !Number.isFinite(Number(orderPrice)) ||
      Number(orderPrice) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Spot Limit Order details",
      });
    }

    const binanceSymbol = symbol.replace("/", "");

    if (!supportedCoins.includes(binanceSymbol)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported cryptocurrency",
      });
    }

    const orderQuantity = Number(quantity);
    const limitPrice = Number(orderPrice);
    const reservedAmount = orderQuantity * limitPrice;

    const account = await DemoTrading.findOne({
      user: req.user._id,
    });

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Demo Trading account not found",
      });
    }

    // Reserve virtual USDT for a pending Buy order
    if (side === "BUY") {
      if (account.balance < reservedAmount) {
        return res.status(400).json({
          success: false,
          message: "Insufficient demo balance for Limit Buy",
        });
      }

      account.balance -= reservedAmount;
    }

    // Reserve coin quantity for a pending Sell order
    if (side === "SELL") {
      const holding = account.holdings.find(
        (item) => item.symbol === symbol
      );

      const availableQuantity = holding
        ? holding.quantity - (holding.reservedQuantity || 0)
        : 0;

      if (availableQuantity < orderQuantity) {
        return res.status(400).json({
          success: false,
          message: "Insufficient available coin quantity",
        });
      }

      holding.reservedQuantity =
        (holding.reservedQuantity || 0) + orderQuantity;
    }

    // Save the order as pending
    account.pendingOrders.push({
      symbol,
      type: "Spot",
      side,
      orderPrice: limitPrice,
      quantity: orderQuantity,
      reservedAmount: side === "BUY" ? reservedAmount : 0,
      reservedQuantity: side === "SELL" ? orderQuantity : 0,
    });

    await account.save();

    return res.status(201).json({
      success: true,
      message: "Spot Limit Order placed successfully",
      data: account,
    });
  } catch (error) {
    console.error("Place Spot Limit Order Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to place Spot Limit Order",
    });
  }
};

// Place a new Futures Limit Long or Short order
const placeFuturesLimitOrder = async (req, res) => {
  try {
    const {
      symbol,
      side,
      quantity,
      orderPrice,
      leverage,
      marginMode,
      stopLoss,
      takeProfit,
    } = req.body;

    // Validate basic Futures Limit Order details
    if (
      !symbol ||
      !["Long", "Short"].includes(side) ||
      !Number.isFinite(Number(quantity)) ||
      Number(quantity) <= 0 ||
      !Number.isFinite(Number(orderPrice)) ||
      Number(orderPrice) <= 0 ||
      !Number.isInteger(Number(leverage)) ||
      Number(leverage) < 1 ||
      Number(leverage) > 20 ||
      !["Isolated", "Cross"].includes(marginMode)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Futures Limit Order details",
      });
    }

    const binanceSymbol = symbol.replace("/", "");

    if (!supportedCoins.includes(binanceSymbol)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported cryptocurrency",
      });
    }

    const orderQuantity = Number(quantity);
    const limitPrice = Number(orderPrice);
    const selectedLeverage = Number(leverage);

    const sl =
      stopLoss === "" || stopLoss == null ? null : Number(stopLoss);

    const tp =
      takeProfit === "" || takeProfit == null ? null : Number(takeProfit);

    if (
      (sl !== null && (!Number.isFinite(sl) || sl <= 0)) ||
      (tp !== null && (!Number.isFinite(tp) || tp <= 0))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Stop Loss or Take Profit price",
      });
    }

    // Validate Stop Loss and Take Profit against Limit Order price
    if (side === "Long") {
      if (
        (sl !== null && sl >= limitPrice) ||
        (tp !== null && tp <= limitPrice)
      ) {
        return res.status(400).json({
          success: false,
          message: "For Long Limit orders, Stop Loss must be below and Take Profit above the limit price",
        });
      }
    }

    if (side === "Short") {
      if (
        (sl !== null && sl <= limitPrice) ||
        (tp !== null && tp >= limitPrice)
      ) {
        return res.status(400).json({
          success: false,
          message: "For Short Limit orders, Stop Loss must be above and Take Profit below the limit price",
        });
      }
    }

    const positionValue = limitPrice * orderQuantity;
    const requiredMargin = positionValue / selectedLeverage;

    if (
      !Number.isFinite(requiredMargin) ||
      requiredMargin <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Futures margin calculation",
      });
    }

    const account = await DemoTrading.findOne({
      user: req.user._id,
    });

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Demo Trading account not found",
      });
    }

    if (account.balance < requiredMargin) {
      return res.status(400).json({
        success: false,
        message: "Insufficient demo balance for Futures Limit Order",
      });
    }

    // Reserve required margin
    account.balance -= requiredMargin;

    // Save Futures Limit Order
    account.pendingOrders.push({
      symbol,
      type: "Futures",
      side,
      orderPrice: limitPrice,
      quantity: orderQuantity,
      leverage: selectedLeverage,
      marginMode,
      stopLoss: sl,
      takeProfit: tp,
      reservedAmount: requiredMargin,
    });

    await account.save();

    return res.status(201).json({
      success: true,
      message: `Futures Limit ${side} order placed successfully`,
      data: account,
    });
  } catch (error) {
    console.error("Place Futures Limit Order Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to place Futures Limit Order",
    });
  }
};

// Cancel a pending Spot or Futures Limit Order
const cancelPendingLimitOrder = async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Limit Order ID is required",
      });
    }

    const account = await DemoTrading.findOne({
      user: req.user._id,
    });

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Demo Trading account not found",
      });
    }

    const order = account.pendingOrders.id(orderId);

    if (!order || !["Spot", "Futures"].includes(order.type)) {
      return res.status(404).json({
        success: false,
        message: "Pending Limit Order not found",
      });
    }

    // Release reserved funds for Spot BUY
    if (order.type === "Spot" && order.side === "BUY") {
      account.balance += order.reservedAmount || 0;
    }

    // Release reserved coins for Spot SELL
    if (order.type === "Spot" && order.side === "SELL") {
      const holding = account.holdings.find(
        (item) => item.symbol === order.symbol
      );

      if (holding) {
        holding.reservedQuantity = Math.max(
          0,
          (holding.reservedQuantity || 0) - order.quantity
        );
      }
    }

    // Release reserved margin for Futures
    if (order.type === "Futures") {
      account.balance += order.reservedAmount || 0;
    }

    order.deleteOne();

    await account.save();

    return res.status(200).json({
      success: true,
      message: `${order.type} Limit Order cancelled successfully`,
      data: account,
    });
  } catch (error) {
    console.error("Cancel Limit Order Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to cancel Limit Order",
    });
  }
};

// Open a new Futures Long or Short position
const openFuturesPosition = async (req, res) => {
  try {
    const {
      symbol,
      side,
      quantity,
      leverage,
      marginMode,
      stopLoss,
      takeProfit,
    } = req.body;

    // Validate basic order details
    if (
      !symbol ||
      !["Long", "Short"].includes(side) ||
      !Number.isFinite(Number(quantity)) ||
      Number(quantity) <= 0 ||
      !Number.isInteger(Number(leverage)) ||
      Number(leverage) < 1 ||
      Number(leverage) > 20 ||
      !["Isolated", "Cross"].includes(marginMode)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Futures trading details",
      });
    }

    const binanceSymbol = symbol.replace("/", "");

    if (!supportedCoins.includes(binanceSymbol)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported cryptocurrency",
      });
    }

    const sl =
      stopLoss === "" || stopLoss == null ? null : Number(stopLoss);

    const tp =
      takeProfit === "" || takeProfit == null ? null : Number(takeProfit);

    if (
      (sl !== null && (!Number.isFinite(sl) || sl <= 0)) ||
      (tp !== null && (!Number.isFinite(tp) || tp <= 0))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Stop Loss or Take Profit prices",
      });
    }

    // Fetch a fresh Futures price for position execution
    const prices = await getFreshFuturesCurrentPrices();

    const selectedCoin = prices.find(
      (coin) => coin.symbol === binanceSymbol
    );

    if (!selectedCoin) {
      return res.status(404).json({
        success: false,
        message: "Market price not available",
      });
    }

    const entryPrice = Number(selectedCoin.price);

    if (!Number.isFinite(entryPrice) || entryPrice <= 0) {
      return res.status(500).json({
        success: false,
        message: "Invalid market price received",
      });
    }

    const positionQuantity = Number(quantity);
    const selectedLeverage = Number(leverage);

    const positionValue = entryPrice * positionQuantity;
    const requiredMargin = positionValue / selectedLeverage;

    if (
      !Number.isFinite(positionValue) ||
      !Number.isFinite(requiredMargin) ||
      positionValue <= 0 ||
      requiredMargin <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Futures position value or margin",
      });
    }

    // Validate Stop Loss and Take Profit against entry price
    if (side === "Long") {
      if (
        (sl !== null && sl >= entryPrice) ||
        (tp !== null && tp <= entryPrice)
      ) {
        return res.status(400).json({
          success: false,
          message: "For Long positions, Stop Loss must be below entry price and Take Profit above entry price",
        });
      }
    }

    if (side === "Short") {
      if (
        (sl !== null && sl <= entryPrice) ||
        (tp !== null && tp >= entryPrice)
      ) {
        return res.status(400).json({
          success: false,
          message: "For Short positions, Stop Loss must be above entry price and Take Profit below entry price",
        });
      }
    }

    const account = await DemoTrading.findOne({
      user: req.user._id,
    });

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Demo Trading account not found",
      });
    }

    if (account.balance < requiredMargin) {
      return res.status(400).json({
        success: false,
        message: "Insufficient demo balance for this position",
      });
    }

    account.balance -= requiredMargin;

    // Create new Futures position
    account.positions.push({
      symbol,
      side,
      entryPrice,
      quantity: positionQuantity,
      margin: requiredMargin,
      leverage: selectedLeverage,
      marginMode,
      stopLoss: sl,
      takeProfit: tp,
    });

    const openedPosition =
      account.positions[account.positions.length - 1];

    // Create linked Futures history record
    account.history.push({
      positionId: openedPosition._id,
      symbol,
      type: "Futures",
      side,
      quantity: positionQuantity,
      price: entryPrice,
      entryPrice,
      exitPrice: null,
      value: positionValue,
      closeValue: null,
      pnl: 0,
      status: "Open",
      date: new Date(),
      closeDate: null,
    });

    await account.save();

    res.status(201).json({
      success: true,
      message: `${side} Futures position opened successfully`,
      data: account,
    });
  } catch (error) {
    console.error("Open Futures Position Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to open Futures position",
    });
  }
};

// Close an existing Futures position and calculate realized PnL
const closeFuturesPosition = async (req, res) => {
  try {
    const { positionId } = req.body;

    if (!positionId) {
      return res.status(400).json({
        success: false,
        message: "Position ID is required",
      });
    }

    const account = await DemoTrading.findOne({
      user: req.user._id,
    });

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Demo Trading account not found",
      });
    }

    const position = account.positions.id(positionId);

    if (!position) {
      return res.status(404).json({
        success: false,
        message: "Open Futures position not found",
      });
    }

    // Fetch a fresh Futures price for position closing
    const prices = await getFreshFuturesCurrentPrices();

    const binanceSymbol = position.symbol.replace("/", "");

    const marketCoin = prices.find(
      (coin) => coin.symbol === binanceSymbol
    );

    if (!marketCoin) {
      return res.status(404).json({
        success: false,
        message: "Current market price unavailable",
      });
    }

    const closingPrice = Number(marketCoin.price);

    if (!Number.isFinite(closingPrice) || closingPrice <= 0) {
      return res.status(500).json({
        success: false,
        message: "Invalid market price received",
      });
    }

    const pnl =
      position.side === "Long"
        ? (closingPrice - position.entryPrice) * position.quantity
        : (position.entryPrice - closingPrice) * position.quantity;

    if (!Number.isFinite(pnl)) {
      return res.status(400).json({
        success: false,
        message: "Invalid realized PnL calculation",
      });
    }

    // Credit released margin and realized PnL
    account.balance += position.margin + pnl;

    account.balance = Math.max(0, account.balance);

    // Find original linked history record
    const trade = account.history.find(
      (item) =>
        item.positionId?.toString() === position._id.toString()
    );

    if (trade) {
      trade.exitPrice = closingPrice;
      trade.closeValue = closingPrice * position.quantity;
      trade.pnl = pnl;
      trade.status = "Closed";
      trade.closeDate = new Date();
    }

    position.deleteOne();

    await account.save();

    return res.status(200).json({
      success: true,
      message: "Futures position closed successfully",
      realizedPnL: pnl,
      closingPrice,
      data: account,
    });
  } catch (error) {
    console.error("Close Futures Position Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to close Futures position",
    });
  }
};

// Get open Futures positions with their current unrealized PnL
const getFuturesPositionsWithPnL = async (req, res) => {
  try {
    const account = await DemoTrading.findOne({
      user: req.user._id,
    });

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Demo Trading account not found",
      });
    }

    // Use cached Futures prices for display and unrealized PnL
    const prices = await getFuturesCurrentPrices();

    const positions = account.positions.map((position) => {
      const binanceSymbol = position.symbol.replace("/", "");

      const marketCoin = prices.find(
        (coin) => coin.symbol === binanceSymbol
      );

      const currentPrice = marketCoin
        ? Number(marketCoin.price)
        : position.entryPrice;

      const unrealizedPnL =
        position.side === "Long"
          ? (currentPrice - position.entryPrice) * position.quantity
          : (position.entryPrice - currentPrice) * position.quantity;

      return {
        _id: position._id,
        symbol: position.symbol,
        side: position.side,
        entryPrice: position.entryPrice,
        currentPrice,
        quantity: position.quantity,
        leverage: position.leverage,
        margin: position.margin,
        marginMode: position.marginMode,
        stopLoss: position.stopLoss,
        takeProfit: position.takeProfit,
        unrealizedPnL,
        positionValue: currentPrice * position.quantity,
      };
    });

    return res.status(200).json({
      success: true,
      data: positions,
    });
  } catch (error) {
    console.error("Get Futures PnL Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to calculate Futures unrealized PnL",
    });
  }
};

// Check whether the user is eligible to claim another 1000 demo USDT
const checkRewardEligibility = async (req, res) => {
  try {
    const account = await DemoTrading.findOne({
      user: req.user._id,
    });

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Demo Trading account not found",
      });
    }

    const hasSpotAssets = account.holdings.some(
      (holding) => holding.quantity > 0.00000001
    );

    const hasOpenPositions = account.positions.length > 0;
    const hasPendingOrders = account.pendingOrders.length > 0;

    const eligible =
      account.balance <= 0.00000001 &&
      !hasSpotAssets &&
      !hasOpenPositions &&
      !hasPendingOrders;

    return res.status(200).json({
      success: true,
      eligible,
      message: eligible
        ? "You can claim your demo reward"
        : "Use your remaining demo balance and close or sell remaining assets first",
      data: {
        balance: account.balance,
        hasSpotAssets,
        hasOpenPositions,
        hasPendingOrders,
        rewardClaims: account.rewardClaims,
      },
    });
  } catch (error) {
    console.error("Reward Eligibility Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to check reward eligibility",
    });
  }
};

// Claim another 1000 virtual USDT when the demo account is exhausted
const claimDemoReward = async (req, res) => {
  try {
    const account = await DemoTrading.findOneAndUpdate(
      {
        user: req.user._id,
        balance: { $lte: 0.00000001 },
        holdings: {
          $not: {
            $elemMatch: {
              quantity: { $gt: 0.00000001 },
            },
          },
        },
        positions: { $size: 0 },
        pendingOrders: { $size: 0 },
      },
      {
        $set: { balance: 1000 },
        $inc: { rewardClaims: 1 },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!account) {
      const existingAccount = await DemoTrading.findOne({
        user: req.user._id,
      });

      if (!existingAccount) {
        return res.status(404).json({
          success: false,
          message: "Demo Trading account not found",
        });
      }

      return res.status(400).json({
        success: false,
        message:
          "Reward is locked. Exhaust your demo balance, close or sell remaining assets, and cancel all pending orders first.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "1000 demo USDT reward claimed successfully",
      data: {
        balance: account.balance,
        rewardClaims: account.rewardClaims,
      },
    });
  } catch (error) {
    console.error("Claim Demo Reward Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to claim demo reward",
    });
  }
};

// Export all Demo Trading controller functions
module.exports = {
  getDemoAccount,
  getDemoMarketPrices,
  executeSpotTrade,
  placeSpotLimitOrder,
  placeFuturesLimitOrder,
  cancelPendingLimitOrder,
  openFuturesPosition,
  closeFuturesPosition,
  getFuturesPositionsWithPnL,
  checkRewardEligibility,
  claimDemoReward,
};
