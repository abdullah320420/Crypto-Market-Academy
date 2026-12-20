
const AIChat = require("../models/AIChat");
// Import the real AI response generator
const { generateAIResponse } = require("../services/aiService");

// Get all conversations belonging to the logged-in user
const getChats = async (req, res) => {
  try {
    const chats = await AIChat.find({
      user: req.user._id,
    }).sort({ updatedAt: -1 });

    res.status(200).json(chats);
  } catch (error) {
    res.status(500).json({
      message: "Failed to load AI chats",
      error: error.message,
    });
  }
};

// Create a new AI conversation
const createChat = async (req, res) => {
  try {
    const chat = await AIChat.create({
      user: req.user._id,
      title: "New Chat",
      messages: [],
    });

    res.status(201).json(chat);
  } catch (error) {
    res.status(500).json({
      message: "Failed to create AI chat",
      error: error.message,
    });
  }
};



const sendMessage = async (req, res) => {
  try {
    // Read the message and its unique retry identifier
    const { message, requestId } = req.body;

    // Validate message and request identifier
    if (
      typeof message !== "string" ||
      !message.trim() ||
      typeof requestId !== "string" ||
      !requestId.trim()
    ) {
      return res.status(400).json({
        message: "Message and request ID are required",
      });
    }

    // Find the conversation owned by the logged-in user
    const chat = await AIChat.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!chat) {
      return res.status(404).json({
        message: "Chat not found",
      });
    }

    // Check whether this request already has an AI response
    const existingReply = chat.messages.find(
      (item) =>
        item.role === "assistant" &&
        item.requestId === requestId
    );

    // Return the existing conversation if the request is complete
    if (existingReply) {
      return res.status(200).json({
        message: "This request was already processed",
        chat,
      });
    }

    // Check whether the user message was saved by an earlier attempt
    const existingMessage = chat.messages.find(
      (item) =>
        item.role === "user" &&
        item.requestId === requestId
    );

    // Save the user's message only for a new request
    if (!existingMessage) {
      chat.messages.push({
        role: "user",
        content: message.trim(),
        requestId,
      });

      // Generate a title from the first user message
      const userMessages = chat.messages.filter(
        (item) => item.role === "user"
      );

      if (userMessages.length === 1) {
        chat.title = message.trim().slice(0, 40);
      }

      // Save the user message before generating the AI response
      await chat.save();
    }

    // Generate the AI response using the saved conversation
    const reply = await generateAIResponse(chat.messages);

    // Save the AI response with the same request ID
    chat.messages.push({
      role: "assistant",
      content: reply,
      requestId,
    });

    // Save the completed conversation
    await chat.save();

    res.status(200).json({
      message: "Message sent successfully",
      chat,
    });
  } catch (error) {
    console.error("AI Chat Error:", error.message);

    res.status(500).json({
      message: "Failed to send message",
      error: error.message,
    });
  }
};


// Delete a conversation belonging to the logged-in user
const deleteChat = async (req, res) => {
  try {
    const chat = await AIChat.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!chat) {
      return res.status(404).json({
        message: "Chat not found",
      });
    }

    res.status(200).json({
      message: "Chat deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete AI chat",
      error: error.message,
    });
  }
};

module.exports = {
  getChats,
  createChat,
  sendMessage,
  deleteChat,
};
