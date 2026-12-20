const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser,
    deleteAccount,
    changePassword,
    verifyEmail,
    forgotPassword,
    resetPassword,
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

// Register Route
router.post("/register", registerUser);

// Verify Email Route
router.get("/verify-email", verifyEmail);

// verify forget password routes
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

// Login Route
router.post("/login", loginUser);

// Change Password Route (Protected)
router.put("/change-password", protect, changePassword);

// Delete Account Route (Protected)
router.delete("/delete-account", protect, deleteAccount);

module.exports = router;