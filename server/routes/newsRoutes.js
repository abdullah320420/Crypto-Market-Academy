
const express = require("express");
const router = express.Router();

// Import controller that returns the latest crypto news
const { fetchLatestNews } = require("../controllers/newsController");

// Public API endpoint for latest news
router.get("/latest", fetchLatestNews);

// Export router to connect it with the Express server
module.exports = router;
