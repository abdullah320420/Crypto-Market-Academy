
const express = require("express");
const router = express.Router();

// Import authentication middleware
const { protect } = require("../middleware/authMiddleware");

// Import watchlist controllers
const {
  getWatchlist,
  addToWatchlist,
  removeFromWatchlist,
} = require("../controllers/watchlistController");

// All watchlist routes require user authentication
router.get("/", protect, getWatchlist);
router.post("/", protect, addToWatchlist);
router.delete("/:symbol", protect, removeFromWatchlist);

// Export watchlist router
module.exports = router;
