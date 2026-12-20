
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

// Import existing MongoDB connection and User model
const connectDB = require("../config/db");
const User = require("../models/User");

// Create the first administrator securely
const createAdmin = async () => {
  try {
    // Read admin details from environment variables
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

    // Ensure all required details are provided
    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error(
        "Please provide ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD."
      );
    }

    // Require a minimum password length
    if (ADMIN_PASSWORD.length < 8) {
      throw new Error("Admin password must be at least 8 characters.");
    }

    // Connect to MongoDB
    await connectDB();

    // Prevent accidentally overwriting an existing account
    const existingUser = await User.findOne({
      email: ADMIN_EMAIL.toLowerCase(),
    });

    if (existingUser) {
      throw new Error(
        "This email already exists. Admin creation stopped safely."
      );
    }

    // Hash the admin password before saving it
    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

    // Create verified administrator account
    await User.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL.toLowerCase(),
      password: hashedPassword,
      role: "admin",
      isVerified: true,
    });

    console.log("Admin account created successfully!");
  } catch (error) {
    console.error("Admin creation failed:", error.message);
  } finally {
    // Close MongoDB connection after script finishes
    await mongoose.disconnect();
    process.exit();
  }
};

createAdmin();
