
const express = require("express");
const router = express.Router();

// Import authentication middleware
const { protect } = require("../middleware/authMiddleware");

// Import Demo Trading controller functions
const {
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
} = require("../controllers/demoTradingController");

// Get or create the logged-in user's Demo Trading account
router.get("/account", protect, getDemoAccount);

// Get live market prices for Demo Trading coins
router.get("/prices", protect, getDemoMarketPrices);
// Execute a Spot Buy or Sell order
router.post("/spot-trade", protect, executeSpotTrade);
// Place a new Spot Limit Buy or Sell order
router.post("/spot-limit", protect, placeSpotLimitOrder);
// Place a new Futures Limit Long or Short order
router.post("/futures-limit", protect, placeFuturesLimitOrder);
// Cancel an existing pending Spot Limit Order
router.post("/limit/cancel", protect, cancelPendingLimitOrder);
// Open a new Futures Long or Short position
router.post("/futures/open", protect, openFuturesPosition);
// Close an existing Futures position
router.post("/futures/close", protect, closeFuturesPosition);
// Get open Futures positions with current unrealized PnL
router.get("/futures/positions", protect, getFuturesPositionsWithPnL);
// Check whether the user can claim another 1000 demo USDT
router.get("/reward/eligibility", protect, checkRewardEligibility);
// Claim another 1000 virtual USDT
router.post("/reward/claim", protect, claimDemoReward);

// Export Demo Trading routes
module.exports = router;
