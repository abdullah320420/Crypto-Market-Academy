const Lesson = require("../models/Lesson");
const User = require("../models/User");

// Get all published learning lessons
const getLessons = async (req, res) => {
  try {
    const lessons = await Lesson.find({ isPublished: true }).sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: lessons.length,
      data: lessons,
    });
  } catch (error) {
    console.error("Get Lessons Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch learning lessons",
    });
  }
};

// Update the educational content of a lesson
const updateLessonContent = async (req, res) => {
  try {
    const { content } = req.body;

    if (typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Lesson content is required",
      });
    }

    const lesson = await Lesson.findByIdAndUpdate(
      req.params.id,
      { content },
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
      message: "Lesson content updated successfully",
      data: lesson,
    });
  } catch (error) {
    console.error("Update Lesson Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update lesson content",
    });
  }
};

// Mark a lesson as completed for the logged-in user
const markLessonCompleted = async (req, res) => {
  try {
    const lessonId = req.params.id;

    // Check whether the requested lesson exists
    const lesson = await Lesson.findById(lessonId);

    if (!lesson || !lesson.isPublished) {
      return res.status(404).json({
        success: false,
        message: "Published lesson not found",
      });
    }

    // Save the lesson ID without creating duplicate entries
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $addToSet: { completedLessons: lesson._id },
      },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: "Lesson marked as completed",
      data: user.completedLessons,
    });
  } catch (error) {
    console.error("Mark Lesson Completed Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to mark lesson as completed",
    });
  }
};

// Get completed lessons of the logged-in user
const getLearningProgress = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(
      "completedLessons"
    );

    res.status(200).json({
      success: true,
      data: user.completedLessons,
      count: user.completedLessons.length,
    });
  } catch (error) {
    console.error("Get Learning Progress Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch learning progress",
    });
  }
};


// Export lesson controller functions
module.exports = {
  getLessons,
  updateLessonContent,
  markLessonCompleted,
  getLearningProgress,
};