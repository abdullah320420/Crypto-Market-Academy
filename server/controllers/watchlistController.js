
const User = require("../models/User");

// Get the logged-in user's watchlist
const getWatchlist = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("watchlist");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      data: user.watchlist,
    });
  } catch (error) {
    console.error("Get Watchlist Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch watchlist",
    });
  }
};

// Add a cryptocurrency symbol to the user's watchlist
const addToWatchlist = async (req, res) => {
  try {
    const { symbol } = req.body;

    if (!symbol || typeof symbol !== "string") {
      return res.status(400).json({
        success: false,
        message: "Valid cryptocurrency symbol is required",
      });
    }

    const normalizedSymbol = symbol.trim().toUpperCase();

    if (!/^[A-Z0-9]{2,15}$/.test(normalizedSymbol)) {
      return res.status(400).json({
        success: false,
        message: "Invalid cryptocurrency symbol",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Avoid saving the same coin more than once
    if (!user.watchlist.includes(normalizedSymbol)) {
      user.watchlist.push(normalizedSymbol);
      await user.save();
    }

    res.status(200).json({
      success: true,
      data: user.watchlist,
      message: "Coin added to watchlist",
    });
  } catch (error) {
    console.error("Add Watchlist Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to add coin to watchlist",
    });
  }
};

// Remove a cryptocurrency symbol from the user's watchlist
const removeFromWatchlist = async (req, res) => {
  try {
    const { symbol } = req.params;
    const normalizedSymbol = symbol.trim().toUpperCase();

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.watchlist = user.watchlist.filter(
      (coin) => coin !== normalizedSymbol
    );

    await user.save();

    res.status(200).json({
      success: true,
      data: user.watchlist,
      message: "Coin removed from watchlist",
    });
  } catch (error) {
    console.error("Remove Watchlist Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to remove coin from watchlist",
    });
  }
};

// Export all watchlist controllers
module.exports = {
  getWatchlist,
  addToWatchlist,
  removeFromWatchlist,
};
