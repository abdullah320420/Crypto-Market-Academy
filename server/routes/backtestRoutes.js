// Import Express to create backtesting API routes
const express = require("express");

// Import authentication middleware
const { protect } = require("../middleware/authMiddleware");

// Import backtesting controller
const { runBacktest } = require("../controllers/backtestController");

// Create Express router
const router = express.Router();

// Run strategy backtesting (protected route)
router.post("/run", protect, runBacktest);

// Export backtesting routes
module.exports = router;