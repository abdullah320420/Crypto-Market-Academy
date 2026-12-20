// Express router for AI Strategy Generation
const express = require("express");
const router = express.Router();

// Import strategy controller
const {
  generateStrategy,
} = require("../controllers/aiStrategyController");

// Import authentication middleware
const { protect } = require("../middleware/authMiddleware");

// Only authenticated users can generate strategies
router.post("/generate", protect, generateStrategy);

// Export router
module.exports = router;