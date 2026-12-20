
const mongoose = require("mongoose");

// Define the structure of each learning lesson
const lessonSchema = new mongoose.Schema(
  {
    // Lesson title
    title: {
      type: String,
      required: true,
      trim: true,
    },

    // Learning category
    category: {
      type: String,
      required: true,
    },

    // Difficulty level
    level: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Beginner",
    },

    // Estimated lesson duration
    duration: {
      type: String,
      default: "10 min",
    },

    // Short lesson description
    description: {
      type: String,
      required: true,
    },

    // Complete educational article content
    content: {
      type: String,
      default: "",
    },

    // Optional lesson image URL
    image: {
      type: String,
      default: "",
    },

    // Control whether users can see this lesson
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Create and export the Lesson model
module.exports = mongoose.model("Lesson", lessonSchema);
