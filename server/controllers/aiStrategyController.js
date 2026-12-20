// Reuse the existing Gemini AI service
const { generateAIResponse } = require("../services/aiService");

// Generate a trading strategy from the user's selected configuration
const generateStrategy = async (req, res) => {
  try {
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

    // Validate essential strategy settings
    if (
      !symbol ||
      !marketType ||
      !timeframe ||
      !direction ||
      (!useEMA && !useRSI)
    ) {
      return res.status(400).json({
        message:
          "Please provide valid strategy settings and enable at least one indicator.",
      });
    }

    // Validate EMA periods
    if (useEMA && (!fastEMA || !slowEMA || fastEMA >= slowEMA)) {
      return res.status(400).json({
        message: "Fast EMA must be smaller than Slow EMA.",
      });
    }

    // Prepare the selected configuration for Gemini
    const strategyPrompt = `
You are the Strategy Generation Assistant for Crypto Market Academy.

Generate an educational cryptocurrency trading strategy using these settings:

Cryptocurrency Pair: ${symbol}
Market Type: ${marketType}
Timeframe: ${timeframe}
Trading Direction: ${direction}

EMA Enabled: ${useEMA}
Fast EMA: ${useEMA ? fastEMA : "Disabled"}
Slow EMA: ${useEMA ? slowEMA : "Disabled"}

RSI Enabled: ${useRSI}
RSI Period: ${useRSI ? rsiPeriod : "Disabled"}
RSI Oversold: ${useRSI ? rsiOversold : "Disabled"}
RSI Overbought: ${useRSI ? rsiOverbought : "Disabled"}

Stop Loss: ${stopLoss}%
Take Profit: ${takeProfit}%

Explain the strategy using these sections:

1. Strategy Overview
2. Indicator Settings
3. Long Entry Conditions
4. Short Entry Conditions
5. Stop Loss and Take Profit
6. Risk Management
7. When to Avoid Trading

Only include directions allowed by the user's selection.
Explain clearly in beginner-friendly language.
Do not invent current market prices or claim that this strategy has been backtested.
Do not guarantee profits.
Respond in English.
`;

    // Ask Gemini to generate the strategy
    const strategy = await generateAIResponse([
      {
        role: "user",
        content: strategyPrompt,
      },
    ]);

    return res.status(200).json({
      message: "Strategy generated successfully.",
      strategy,
    });
  } catch (error) {
    console.error("Strategy generation error:", error);

    return res.status(500).json({
      message: "Unable to generate strategy. Please try again.",
    });
  }
};

// Export controller for the route
module.exports = { generateStrategy };