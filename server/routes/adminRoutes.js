
const express = require("express");
const router = express.Router();

// Import authentication and admin authorization middleware
const { protect } = require("../middleware/authMiddleware");
const admin = require("../middleware/adminMiddleware");

// Import database models
const User = require("../models/User");
const Lesson = require("../models/Lesson");

// Import Demo Trading model for Admin Trading Report
const DemoTrading = require("../models/DemoTrading");


// Get all registered normal users for Admin User Management
router.get("/users", protect, admin, async (req, res) => {
  try {
    // Fetch normal users, including older accounts without a saved role
    const users = await User.find({
      $or: [
        { role: "user" },
        { role: { $exists: false } },
      ],
    })
      // Never send passwords or private authentication tokens
      .select("name email username role isVerified createdAt")
      // Show newest registered users first
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch registered users",
      error: error.message,
    });
  }
});

// Get Admin Dashboard Statistics
router.get("/dashboard-stats", protect, admin, async (req, res) => {
  try {
    // Count all registered users
    const totalUsers = await User.countDocuments();

    // Count users whose email is verified
    const verifiedUsers = await User.countDocuments({
      isVerified: true,
    });

    // Count all learning lessons
    const totalLessons = await Lesson.countDocuments();

    // Count lessons available to users
    const publishedLessons = await Lesson.countDocuments({
      isPublished: true,
    });

    // Send dashboard statistics
    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        verifiedUsers,
        totalLessons,
        publishedLessons,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch admin dashboard statistics",
      error: error.message,
    });
  }
});


// Get Learning Report for Admin
router.get("/learning-report", protect, admin, async (req, res) => {
  try {
    // Find all normal users, including older accounts without a role
    const users = await User.find({
      $or: [
        { role: "user" },
        { role: { $exists: false } },
      ],
    })
      // Select only the information required for the learning report
      .select("name email username completedLessons createdAt")

      // Replace completed lesson IDs with their actual lesson details
      .populate("completedLessons", "title category level");

    // Count all published lessons available to students
    const totalLessons = await Lesson.countDocuments({
      isPublished: true,
    });

    // Count students who have completed at least one lesson
    const activeLearners = users.filter(
      (user) => user.completedLessons.length > 0
    ).length;

    // Calculate the total number of completed lessons across all students
    const totalCompletions = users.reduce(
      (total, user) => total + user.completedLessons.length,
      0
    );

    // Prepare individual learning progress for every student
    const studentProgress = users.map((user) => {
      const completedCount = user.completedLessons.length;

      // Calculate completion percentage using published lessons
      const completionPercentage =
        totalLessons > 0
          ? Math.round((completedCount / totalLessons) * 100)
          : 0;

      return {
        _id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        createdAt: user.createdAt,
        completedCount,
        totalLessons,
        completionPercentage,
        completedLessons: user.completedLessons,
      };
    });

    // Send learning report statistics and student progress
    res.status(200).json({
      success: true,
      stats: {
        totalStudents: users.length,
        activeLearners,
        totalCompletions,
        totalLessons,
      },
      students: studentProgress,
    });
  } catch (error) {
    console.error("Learning Report Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch learning report",
    });
  }
});

// Get Demo Trading Report for Admin
router.get("/trading-report", protect, admin, async (req, res) => {
  try {
    // Fetch all Demo Trading accounts with their registered user details
    const accounts = await DemoTrading.find()
      .populate("user", "name email username")
      .lean();

    // Initialize overall trading statistics
    const stats = {
      totalAccounts: accounts.length,
      totalTrades: 0,
      spotTrades: 0,
      futuresTrades: 0,
      openTrades: 0,
      closedTrades: 0,
      profitableTrades: 0,
      losingTrades: 0,
      pendingOrders: 0,
      openPositions: 0,
      totalRealizedPnL: 0,
    };

    // Prepare individual trading activity for every account
    const users = accounts.map((account) => {
      const history = account.history || [];
      const positions = account.positions || [];
      const pendingOrders = account.pendingOrders || [];

      // Count executed trades from saved history records
      const spotTrades = history.filter(
        (trade) => trade.type === "Spot"
      ).length;

      const futuresTrades = history.filter(
        (trade) => trade.type === "Futures"
      ).length;

      const openTrades = history.filter(
        (trade) => trade.status === "Open"
      ).length;

      const closedTrades = history.filter(
        (trade) => trade.status === "Closed"
      ).length;

      // Only closed trades contribute to realized PnL
      const realizedTrades = history.filter(
        (trade) =>
          trade.status === "Closed" &&
          Number.isFinite(Number(trade.pnl))
      );

      const totalRealizedPnL = realizedTrades.reduce(
        (total, trade) => total + Number(trade.pnl || 0),
        0
      );

      // Count profitable and losing closed trades
      const profitableTrades = realizedTrades.filter(
        (trade) => Number(trade.pnl) > 0
      ).length;

      const losingTrades = realizedTrades.filter(
        (trade) => Number(trade.pnl) < 0
      ).length;

      // Update overall platform statistics
      stats.totalTrades += history.length;
      stats.spotTrades += spotTrades;
      stats.futuresTrades += futuresTrades;
      stats.openTrades += openTrades;
      stats.closedTrades += closedTrades;
      stats.profitableTrades += profitableTrades;
      stats.losingTrades += losingTrades;
      stats.pendingOrders += pendingOrders.length;
      stats.openPositions += positions.length;
      stats.totalRealizedPnL += totalRealizedPnL;

      // Return individual account trading activity
      return {
        userId: account.user?._id || null,
        name: account.user?.name || "Deleted User",
        email: account.user?.email || "N/A",
        username: account.user?.username || "N/A",
        balance: account.balance || 0,
        totalTrades: history.length,
        spotTrades,
        futuresTrades,
        openTrades,
        closedTrades,
        profitableTrades,
        losingTrades,
        pendingOrders: pendingOrders.length,
        openPositions: positions.length,
        totalRealizedPnL,
        rewardClaims: account.rewardClaims || 0,
      };
    });

    // Send overall and individual trading statistics
    res.status(200).json({
      success: true,
      stats,
      users,
    });
  } catch (error) {
    console.error("Admin Trading Report Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch Admin Trading Report",
    });
  }
});

module.exports = router;
