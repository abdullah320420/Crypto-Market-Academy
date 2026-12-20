
const express = require("express");
const router = express.Router();

// Protect AI chat routes using existing authentication
const { protect } = require("../middleware/authMiddleware");

// Import AI chat controller functions
const {
  getChats,
  createChat,
    sendMessage,
  deleteChat,
} = require("../controllers/aiChatController");

// Get all chats of the logged-in user
router.get("/", protect, getChats);

// Create a new conversation
router.post("/", protect, createChat);

// Send a message in an existing conversation
router.post("/:id/messages", protect, sendMessage);

// Delete a specific conversation
router.delete("/:id", protect, deleteChat);

module.exports = router;
