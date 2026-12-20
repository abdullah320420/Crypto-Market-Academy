const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    username: {
    type: String,
    required: false,
    unique: true,
    sparse: true,
    trim: true,
    },

    password: {
      type: String,
      required: true,
    },

        // Store user's profile picture
    profileImage: {
      type: String,
      default: "",
    },

    // Identify whether this account belongs to a normal user or admin
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },


    isVerified: {
  type: Boolean,
  default: false,
},

verificationToken: {
  type: String,
},

verificationTokenExpiry: {
  type: Date,
},

resetPasswordToken: {
  type: String,
},

resetPasswordExpiry: {
  type: Date,
},

watchlist: {
  type: [String],
  default: [],
},

// Store IDs of lessons completed by this user
completedLessons: {
  type: [mongoose.Schema.Types.ObjectId],
  ref: "Lesson",
  default: [],
},
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);