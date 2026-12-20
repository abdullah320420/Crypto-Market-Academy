const express = require("express");
const router = express.Router();

// Import Dashboard market controllers
const {
  getMarketOverview,
  getGlobalMarketOverview,
  getMarketCandles,
  getMarketCoins,
    getFuturesMarketData,
      getFutures24hMarketStats,
      getFuturesMarketCandles,
} = require("../controllers/marketController");

// Public route: Get live Dashboard market data
router.get("/overview", getMarketOverview);
// Public route: Get live cryptocurrency prices for Market Data page
router.get("/coins", getMarketCoins);
// Public route: Get global cryptocurrency market statistics
router.get("/global", getGlobalMarketOverview);
// Public route: Get candlestick chart data for a selected cryptocurrency
router.get("/candles", getMarketCandles);
// Public route: Get live Open Interest and Funding Rate
router.get("/futures", getFuturesMarketData);
// Provide Futures 24-hour market statistics
router.get("/futures-stats", getFutures24hMarketStats);
// Provide separate Futures candlestick chart data
router.get("/futures-candles", getFuturesMarketCandles);

// Export router to connect with the main server
module.exports = router;