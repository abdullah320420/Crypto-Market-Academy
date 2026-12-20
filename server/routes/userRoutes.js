
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const User = require("../models/User");

// Get logged-in user's profile
router.get("/profile", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");

    res.status(200).json({
      message: "User profile accessed successfully",
      user,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch profile",
      error: error.message,
    });
  }
});

// Update logged-in user's profile and picture
router.put("/profile", protect, async (req, res) => {
  try {
    const { name, email, username, profileImage } = req.body;

    if (!name || !email || !username) {
      return res.status(400).json({
        message: "Name, email and username are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();

    // Check if email belongs to another user
    const existingEmail = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.user._id },
    });

    if (existingEmail) {
      return res.status(400).json({
        message: "Email is already in use",
      });
    }

    // Check if username belongs to another user
    const existingUsername = await User.findOne({
      username: normalizedUsername,
      _id: { $ne: req.user._id },
    });

    if (existingUsername) {
      return res.status(400).json({
        message: "Username is already taken",
      });
    }

    // Prepare profile update
    const updateData = {
      name: name.trim(),
      email: normalizedEmail,
      username: normalizedUsername,
    };

    // Save profile picture when provided
    if (profileImage !== undefined) {
      updateData.profileImage = profileImage;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    ).select("-password");

    res.status(200).json({
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    res.status(500).json({
      message: "Profile update failed",
      error: error.message,
    });
  }
});

module.exports = router;
