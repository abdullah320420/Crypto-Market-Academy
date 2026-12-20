// Import Binance Spot and Futures historical candle functions
const {
  getCandlestickData,
  getFuturesCandlestickData,
  } = require("../services/marketService");
  // Calculate Exponential Moving Average (EMA) from closing prices
const calculateEMA = (prices, period) => {
  // EMA requires enough candles to calculate
  if (prices.length < period) {
    return prices.map(() => null);
  }

  const emaValues = Array(prices.length).fill(null);

  // Calculate the initial EMA using Simple Moving Average (SMA)
  const initialSMA =
    prices.slice(0, period).reduce((sum, price) => sum + price, 0) /
    period;

  emaValues[period - 1] = initialSMA;

  // EMA multiplier gives more importance to recent prices
  const multiplier = 2 / (period + 1);

  // Calculate remaining EMA values
  for (let i = period; i < prices.length; i++) {
    emaValues[i] =
      (prices[i] - emaValues[i - 1]) * multiplier +
      emaValues[i - 1];
  }

  return emaValues;
};
// Calculate Relative Strength Index (RSI) using Wilder's smoothing method
const calculateRSI = (prices, period) => {
  const rsiValues = Array(prices.length).fill(null);

  // RSI requires enough closing prices
  if (prices.length <= period) {
    return rsiValues;
  }

  let averageGain = 0;
  let averageLoss = 0;

  // Calculate initial average gains and losses
  for (let i = 1; i <= period; i++) {
    const change = prices[i] - prices[i - 1];

    if (change > 0) {
      averageGain += change;
    } else {
      averageLoss += Math.abs(change);
    }
  }

  averageGain /= period;
  averageLoss /= period;

  // Calculate the first RSI value
  const calculateRSIValue = () => {
    if (averageLoss === 0) return 100;

    const relativeStrength = averageGain / averageLoss;
    return 100 - 100 / (1 + relativeStrength);
  };

  rsiValues[period] = calculateRSIValue();

  // Apply Wilder's smoothing to remaining candles
  for (let i = period + 1; i < prices.length; i++) {
    const change = prices[i] - prices[i - 1];

    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? Math.abs(change) : 0;

    averageGain =
      (averageGain * (period - 1) + gain) / period;

    averageLoss =
      (averageLoss * (period - 1) + loss) / period;

    rsiValues[i] = calculateRSIValue();
  }

  return rsiValues;
};

// Convert Binance raw candle arrays into readable candle objects
const processCandles = (rawCandles) => {
  return rawCandles.map((candle) => ({
    openTime: Number(candle[0]),
    open: Number(candle[1]),
    high: Number(candle[2]),
    low: Number(candle[3]),
    close: Number(candle[4]),
    closeTime: Number(candle[6]),
  }));
};

// Identify Long and Short entry signals using EMA and RSI
const generateEntrySignal = (
  index,
  candles,
  emaFast,
  emaSlow,
  rsiValues,
  config
) => {
  const {
    useEMA,
    useRSI,
    direction,
    marketType,
    rsiOversold,
    rsiOverbought,
  } = config;

  // Previous and current candle indicators
  const previousFast = emaFast[index - 1];
  const currentFast = emaFast[index];

  const previousSlow = emaSlow[index - 1];
  const currentSlow = emaSlow[index];

  const currentRSI = rsiValues[index];
    // Previous RSI value helps identify RSI threshold crossovers
  const previousRSI = rsiValues[index - 1];

  // Check whether EMA values are available
  const emaReady =
    !useEMA ||
    (
      previousFast !== null &&
      previousSlow !== null &&
      currentFast !== null &&
      currentSlow !== null
    );

  // Check whether RSI values are available
  const rsiReady =
    !useRSI ||
    (
      currentRSI !== null &&
      (useEMA || previousRSI !== null)
    );

  if (!emaReady || !rsiReady) {
    return null;
  }

  // EMA crossover conditions
  const bullishCross =
    useEMA &&
    previousFast <= previousSlow &&
    currentFast > currentSlow;

  const bearishCross =
    useEMA &&
    previousFast >= previousSlow &&
    currentFast < currentSlow;

  // Selected RSI confirmation levels
  const oversold = Number(rsiOversold);
  const overbought = Number(rsiOverbought);

  // RSI confirmation for EMA-based strategies
  const bullishRSI =
    !useRSI ||
    (
      currentRSI >= oversold &&
      currentRSI <= overbought
    );

  const bearishRSI =
    !useRSI ||
    (
      currentRSI >= oversold &&
      currentRSI <= overbought
    );

  // RSI crossover signals when EMA is disabled
  const rsiLongCross =
    useRSI &&
    previousRSI < oversold &&
    currentRSI >= oversold;

  const rsiShortCross =
    useRSI &&
    previousRSI > overbought &&
    currentRSI <= overbought;

  // Long entry signal
  const longSignal = useEMA
    ? bullishCross && bullishRSI
    : rsiLongCross;

  // Short entry signal (Futures only)
  const shortSignal =
    marketType === "futures" &&
    (
      useEMA
        ? bearishCross && bearishRSI
        : rsiShortCross
    );

      // Return the detected trading direction
  if (direction !== "short" && longSignal) {
    return "long";
  }

  if (shortSignal) {
    return "short";
  }

  // No valid entry signal
  return null;
};

    // Simulate trades using historical candles and generated signals
const simulateTrades = (candles, indicators, config) => {
  // Educational backtesting assumptions
  const POSITION_SIZE = 100;
  const TRADING_FEE = 0.001;
  const SLIPPAGE = 0.0005;

  // Store all completed trades
  const trades = [];

  // Track the currently open position
  let openPosition = null;

  // Convert selected risk settings into percentages
  const stopLossPercent = Number(config.stopLoss) / 100;
  const takeProfitPercent = Number(config.takeProfit) / 100;

    // Check each historical candle for trade exits and new entries
  for (let i = 1; i < candles.length; i++) {
        // Remember whether a position was already open before this candle
    const hadOpenPosition = Boolean(openPosition);
    const candle = candles[i];

    // Check whether an existing position has reached SL or TP
    if (openPosition) {
      let exitPrice = null;
      let exitReason = null;

      if (openPosition.type === "long") {
        const stopHit = candle.low <= openPosition.stopLoss;
        const targetHit = candle.high >= openPosition.takeProfit;

        // If both levels are touched, assume Stop Loss first
        if (stopHit) {
          exitPrice = openPosition.stopLoss;
          exitReason = "Stop Loss";
        } else if (targetHit) {
          exitPrice = openPosition.takeProfit;
          exitReason = "Take Profit";
        }
      } else {
        const stopHit = candle.high >= openPosition.stopLoss;
        const targetHit = candle.low <= openPosition.takeProfit;

        // If both levels are touched, assume Stop Loss first
        if (stopHit) {
          exitPrice = openPosition.stopLoss;
          exitReason = "Stop Loss";
        } else if (targetHit) {
          exitPrice = openPosition.takeProfit;
          exitReason = "Take Profit";
        }
      }

      // Close the position when SL or TP is reached
      if (exitPrice !== null) {
        // Apply slippage to the exit execution price
        const executedExitPrice =
          openPosition.type === "long"
            ? exitPrice * (1 - SLIPPAGE)
            : exitPrice * (1 + SLIPPAGE);

        const quantity = POSITION_SIZE / openPosition.entryPrice;

        // Calculate profit or loss before trading fees
        const grossPnL =
          openPosition.type === "long"
            ? (executedExitPrice - openPosition.entryPrice) * quantity
            : (openPosition.entryPrice - executedExitPrice) * quantity;

        // Calculate entry and exit trading fees
        const entryFee = POSITION_SIZE * TRADING_FEE;
        const exitFee =
          executedExitPrice * quantity * TRADING_FEE;

        const netPnL = grossPnL - entryFee - exitFee;

        // Save the completed trade
        trades.push({
          type: openPosition.type,
          entryPrice: openPosition.entryPrice,
          exitPrice: executedExitPrice,
          entryTime: openPosition.entryTime,
          exitTime: candle.closeTime,
          reason: exitReason,
          grossPnL,
          fees: entryFee + exitFee,
          netPnL,
        });

        // Mark the position as closed
        openPosition = null;
      }
    }

        // Open a new position only when no trade is currently active
        if (!openPosition && !hadOpenPosition && i >= 1) {
      // Generate signal from the previous completed candle
      const signal = generateEntrySignal(
        i - 1,
        candles,
        indicators.emaFast,
        indicators.emaSlow,
        indicators.rsiValues,
        config
      );

      if (signal) {
        // Execute entry at the current candle's opening price
        const executedEntryPrice =
          signal === "long"
            ? candle.open * (1 + SLIPPAGE)
            : candle.open * (1 - SLIPPAGE);

        // Calculate Stop Loss and Take Profit levels
        const stopLoss =
          signal === "long"
            ? executedEntryPrice * (1 - stopLossPercent)
            : executedEntryPrice * (1 + stopLossPercent);

        const takeProfit =
          signal === "long"
            ? executedEntryPrice * (1 + takeProfitPercent)
            : executedEntryPrice * (1 - takeProfitPercent);

        // Save the newly opened position
        openPosition = {
          type: signal,
          entryPrice: executedEntryPrice,
          entryTime: candle.openTime,
          stopLoss,
          takeProfit,
        };
      }
    }

  }

    // Close any remaining open position at the final candle's close
  if (openPosition) {
    const finalCandle = candles[candles.length - 1];

    // Apply slippage to the final exit price
    const executedExitPrice =
      openPosition.type === "long"
        ? finalCandle.close * (1 - SLIPPAGE)
        : finalCandle.close * (1 + SLIPPAGE);

    const quantity = POSITION_SIZE / openPosition.entryPrice;

    // Calculate final trade profit or loss
    const grossPnL =
      openPosition.type === "long"
        ? (executedExitPrice - openPosition.entryPrice) * quantity
        : (openPosition.entryPrice - executedExitPrice) * quantity;

    // Calculate both entry and exit fees
    const entryFee = POSITION_SIZE * TRADING_FEE;
    const exitFee = executedExitPrice * quantity * TRADING_FEE;

    const netPnL = grossPnL - entryFee - exitFee;

    // Save the final trade
    trades.push({
      type: openPosition.type,
      entryPrice: openPosition.entryPrice,
      exitPrice: executedExitPrice,
      entryTime: openPosition.entryTime,
      exitTime: finalCandle.closeTime,
      reason: "End of Test",
      grossPnL,
      fees: entryFee + exitFee,
      netPnL,
    });
  }

  return trades;
};

// Calculate overall performance statistics from completed trades
const calculateBacktestMetrics = (trades) => {
  const startingCapital = 1000;

  // Separate profitable and losing trades
  const winningTrades = trades.filter((trade) => trade.netPnL > 0);
  const losingTrades = trades.filter((trade) => trade.netPnL < 0);

  const totalTrades = trades.length;
  const wins = winningTrades.length;
  const losses = losingTrades.length;

  // Calculate total profit and loss
  const grossProfit = winningTrades.reduce(
    (sum, trade) => sum + trade.netPnL,
    0
  );

  const grossLoss = Math.abs(
    losingTrades.reduce((sum, trade) => sum + trade.netPnL, 0)
  );

  const netPnL = trades.reduce(
    (sum, trade) => sum + trade.netPnL,
    0
  );

  // Calculate win rate and average trade results
  const winRate =
    totalTrades > 0 ? (wins / totalTrades) * 100 : 0;

  const averageWin = wins > 0 ? grossProfit / wins : 0;
  const averageLoss = losses > 0 ? grossLoss / losses : 0;

  // Calculate profit factor and average reward-to-risk ratio
  const profitFactor =
    grossLoss > 0
      ? grossProfit / grossLoss
      : grossProfit > 0
        ? null
        : 0;

  const averageRewardRisk =
    averageLoss > 0 ? averageWin / averageLoss : null;

  // Calculate maximum drawdown using the equity curve
  let equity = startingCapital;
  let peakEquity = startingCapital;
  let maxDrawdown = 0;

  trades.forEach((trade) => {
    equity += trade.netPnL;

    peakEquity = Math.max(peakEquity, equity);

    const drawdown =
      peakEquity > 0
        ? ((peakEquity - equity) / peakEquity) * 100
        : 0;

    maxDrawdown = Math.max(maxDrawdown, drawdown);
  });

  // Calculate Long and Short trade performance separately
  const calculateDirectionStats = (direction) => {
    const selectedTrades = trades.filter(
      (trade) => trade.type === direction
    );

    const directionWins = selectedTrades.filter(
      (trade) => trade.netPnL > 0
    ).length;

    return {
      totalTrades: selectedTrades.length,
      wins: directionWins,
      losses: selectedTrades.filter(
        (trade) => trade.netPnL < 0
      ).length,
      winRate:
        selectedTrades.length > 0
          ? (directionWins / selectedTrades.length) * 100
          : 0,
      netPnL: selectedTrades.reduce(
        (sum, trade) => sum + trade.netPnL,
        0
      ),
    };
  };

  return {
    startingCapital,
    endingCapital: startingCapital + netPnL,
    totalTrades,
    wins,
    losses,
    winRate,
    grossProfit,
    grossLoss,
    netPnL,
    profitFactor,
    averageWin,
    averageLoss,
    averageRewardRisk,
    maxDrawdown,
    longPerformance: calculateDirectionStats("long"),
    shortPerformance: calculateDirectionStats("short"),
  };
};

// Run historical backtesting using the selected strategy settings
const runBacktest = async (req, res) => {
  try {
    // Read strategy settings sent by the frontend
    const {
      symbol,
      marketType,
      timeframe,
      direction,
      useEMA,
      fastEMA,
      slowEMA,
      useRSI,
      rsiPeriod,
      rsiOversold,
      rsiOverbought,
      stopLoss,
      takeProfit,
    } = req.body;

    // Validate required strategy settings
    if (!symbol || !marketType || !timeframe || !direction) {
      return res.status(400).json({
        message: "Missing required backtesting settings.",
      });
    }

        // Validate the selected trading pair
    if (!/^[A-Z0-9]{2,20}$/.test(symbol)) {
      return res.status(400).json({
        message: "Invalid trading pair.",
      });
    }

    // Validate market type and trading direction
    if (!["spot", "futures"].includes(marketType)) {
      return res.status(400).json({
        message: "Invalid market type.",
      });
    }

    if (!["both", "long", "short"].includes(direction)) {
      return res.status(400).json({
        message: "Invalid trading direction.",
      });
    }

    // Validate supported Binance candle timeframes
    const allowedTimeframes = [
      "5m", "15m", "30m", "1h", "4h", "1d",
    ];

    if (!allowedTimeframes.includes(timeframe)) {
      return res.status(400).json({
        message: "Invalid timeframe.",
      });
    }

    // Spot trading does not support short positions
    if (marketType === "spot" && direction === "short") {
      return res.status(400).json({
        message: "Short positions are only available in Futures mode.",
      });
    }

        // Ensure at least one indicator is enabled
    if (useEMA !== true && useRSI !== true) {
      return res.status(400).json({
        message: "Please enable at least one indicator (EMA or RSI).",
      });
    }

    // Validate EMA periods when EMA is enabled
    if (
      useEMA &&
      (
        !Number.isInteger(Number(fastEMA)) ||
        !Number.isInteger(Number(slowEMA)) ||
        Number(fastEMA) < 2 ||
        Number(slowEMA) <= Number(fastEMA) ||
        Number(slowEMA) > 200
      )
    ) {
      return res.status(400).json({
        message: "Invalid EMA settings. Slow EMA must be greater than Fast EMA.",
      });
    }

    // Validate RSI settings when RSI is enabled
    if (
      useRSI &&
      (
        !Number.isInteger(Number(rsiPeriod)) ||
        Number(rsiPeriod) < 2 ||
        Number(rsiPeriod) > 100 ||
        Number(rsiOversold) < 1 ||
        Number(rsiOverbought) > 99 ||
        Number(rsiOversold) >= Number(rsiOverbought)
      )
    ) {
      return res.status(400).json({
        message: "Invalid RSI settings.",
      });
    }

    // Validate stop-loss and take-profit percentages
    if (
      !Number.isFinite(Number(stopLoss)) ||
      !Number.isFinite(Number(takeProfit)) ||
      Number(stopLoss) <= 0 ||
      Number(takeProfit) <= 0 ||
      Number(stopLoss) > 50 ||
      Number(takeProfit) > 100
    ) {
      return res.status(400).json({
        message: "Invalid Stop Loss or Take Profit percentage.",
      });
    }

    // Fetch up to 500 historical candles from Binance
    const rawCandles =
      marketType === "futures"
        ? await getFuturesCandlestickData(symbol, timeframe, 500)
        : await getCandlestickData(symbol, timeframe, 500);

    // Convert raw Binance data into readable candle objects
    const candles = processCandles(rawCandles);

    // Ensure enough historical candles are available
    if (candles.length < 50) {
      return res.status(400).json({
        message: "Not enough historical candles for backtesting.",
      });
    }

    // Extract closing prices for indicator calculations
    const closingPrices = candles.map((candle) => candle.close);

    // Calculate selected indicators
    const emaFast = useEMA
      ? calculateEMA(closingPrices, Number(fastEMA))
      : [];

    const emaSlow = useEMA
      ? calculateEMA(closingPrices, Number(slowEMA))
      : [];

    const rsiValues = useRSI
      ? calculateRSI(closingPrices, Number(rsiPeriod))
      : [];

        // Run the historical trade simulation
    const trades = simulateTrades(
      candles,
      {
        emaFast,
        emaSlow,
        rsiValues,
      },
      {
        useEMA,
        useRSI,
        direction,
        marketType,
        rsiOversold,
        rsiOverbought,
        stopLoss,
        takeProfit,
      }
    );

    // Calculate performance metrics from completed trades
    const metrics = calculateBacktestMetrics(trades);

    // Return actual backtesting results
    return res.status(200).json({
      message: "Backtesting completed successfully.",
      data: {
        symbol,
        marketType,
        timeframe,
        totalCandles: candles.length,
        settings: {
          direction,
          useEMA,
          fastEMA: useEMA ? Number(fastEMA) : null,
          slowEMA: useEMA ? Number(slowEMA) : null,
          useRSI,
          rsiPeriod: useRSI ? Number(rsiPeriod) : null,
          rsiOversold: useRSI ? Number(rsiOversold) : null,
          rsiOverbought: useRSI ? Number(rsiOverbought) : null,
          stopLoss: Number(stopLoss),
          takeProfit: Number(takeProfit),
        },
        assumptions: {
          startingCapital: 1000,
          positionSize: 100,
          tradingFeePerSide: "0.1%",
          slippagePerSide: "0.05%",
        },
        metrics,
        trades,
      },
    });

  } catch (error) {
    console.error("Backtesting Error:", error.message);

    return res.status(500).json({
      message: "Unable to run backtesting.",
    });
  }
};

// Export the backtesting controller for API routes
module.exports = {
  runBacktest,
};
