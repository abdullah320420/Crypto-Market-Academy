const connectDB = require("./config/db");
const dotenv = require("dotenv");
const Lesson = require("./models/Lesson");

// Load environment variables from .env
dotenv.config();

// Existing 7 learning lessons from the frontend
const lessons = [
  {
    title: "Introduction to Cryptocurrency",
    category: "Basics",
    level: "Beginner",
    duration: "12 min",
    description:
      "Understand cryptocurrency, blockchain and how crypto markets work.",
  },
  {
    title: "Understanding Candlestick Charts",
    category: "Candlestick Patterns",
    level: "Beginner",
    duration: "18 min",
    description:
      "Learn candle structure, open, close, high, low and market sentiment.",
  },
  {
    title: "Support and Resistance",
    category: "Technical Analysis",
    level: "Beginner",
    duration: "15 min",
    description:
      "Identify important price levels and understand market reactions.",
  },
  {
    title: "Chart Patterns and Breakouts",
    category: "Chart Patterns",
    level: "Intermediate",
    duration: "22 min",
    description:
      "Explore triangles, flags, head and shoulders and breakout structures.",
  },
  {
    title: "Introduction to ICT and SMC",
    category: "ICT / SMC",
    level: "Intermediate",
    duration: "25 min",
    description:
      "Understand liquidity, order blocks, fair value gaps and market structure.",
  },
  {
    title: "Risk and Money Management",
    category: "Risk Management",
    level: "Beginner",
    duration: "16 min",
    description:
      "Learn position sizing, risk-reward ratio and capital protection.",
  },
  {
    title: "Trading Strategy Development",
    category: "Trading Strategies",
    level: "Advanced",
    duration: "30 min",
    description:
      "Build a structured trading plan with entry, exit and risk rules.",
  },
];

// Insert lessons into MongoDB
const seedLessons = async () => {
  try {
   await connectDB();

    console.log("MongoDB connected for lesson seeding");

    // Prevent duplicate insertion if script runs again
    const existingLessons = await Lesson.countDocuments();

    if (existingLessons > 0) {
      console.log("Lessons already exist. No new lessons inserted.");
      return;
    }

    await Lesson.insertMany(lessons);

    console.log("Successfully inserted 7 learning lessons");
  } catch (error) {
    console.error("Lesson seeding error:", error.message);
  } finally {
   
    console.log("MongoDB connection closed");
  }
};

// Run the seed script
seedLessons();
