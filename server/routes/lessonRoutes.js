
const express = require("express");
const router = express.Router();

// Lesson controller functions
const {
  getLessons,
  updateLessonContent,
  markLessonCompleted,
  getLearningProgress,
} = require("../controllers/lessonController");

// Authentication and admin authorization
const {
  protect,
  requireAdmin,
} = require("../middleware/authMiddleware");

// Lesson model
const Lesson = require("../models/Lesson");

// Public: Get published lessons
router.get("/", getLessons);

// Admin: Get all lessons, including unpublished ones
router.get("/admin/all", protect, requireAdmin, async (req, res) => {
  try {
    const lessons = await Lesson.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: lessons.length,
      data: lessons,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch admin lessons",
    });
  }
});

// User: Get learning progress
router.get("/progress", protect, getLearningProgress);

// User: Mark lesson as completed
router.put("/:id/complete", protect, markLessonCompleted);

// Admin: Create new lesson
router.post("/admin", protect, requireAdmin, async (req, res) => {
  try {
    const {
      title,
      category,
      level,
      duration,
      description,
      content,
      image,
      isPublished,
    } = req.body;

    if (!title || !category || !description) {
      return res.status(400).json({
        success: false,
        message: "Title, category and description are required",
      });
    }

    const lesson = await Lesson.create({
      title,
      category,
      level,
      duration,
      description,
      content,
      image,
      isPublished,
    });

    res.status(201).json({
      success: true,
      message: "Lesson created successfully",
      data: lesson,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to create lesson",
    });
  }
});

// Admin: Update complete lesson
router.put("/admin/:id", protect, requireAdmin, async (req, res) => {
  try {
    const allowedFields = [
      "title",
      "category",
      "level",
      "duration",
      "description",
      "content",
      "image",
      "isPublished",
    ];

    const updateData = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    const lesson = await Lesson.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Lesson updated successfully",
      data: lesson,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to update lesson",
    });
  }
});

// Admin: Delete lesson
router.delete("/admin/:id", protect, requireAdmin, async (req, res) => {
  try {
    const lesson = await Lesson.findByIdAndDelete(req.params.id);

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Lesson deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to delete lesson",
    });
  }
});

// Existing lesson content update endpoint
router.put("/:id/content", updateLessonContent);

module.exports = router;
