const crypto = require("crypto");
const sendEmail = require("../utils/emailService");
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Generate JWT Token
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

// Register user
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Please provide name, email and password",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "User already exists with this email",
      });
    }

    const baseUsername =
      name.toLowerCase().replace(/[^a-z0-9]/g, "") || "user";

    let username = baseUsername;
    let counter = 1;

    while (await User.findOne({ username })) {
      username = `${baseUsername}${counter}`;
      counter++;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const verificationToken = crypto.randomBytes(32).toString("hex");

    const hashedVerificationToken = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    const user = await User.create({
      name,
      email: normalizedEmail,
      username,
      password: hashedPassword,
      isVerified: false,
      verificationToken: hashedVerificationToken,
      verificationTokenExpiry: Date.now() + 24 * 60 * 60 * 1000,
    });

    const verificationLink =
      `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}&email=${encodeURIComponent(normalizedEmail)}`;

    try {
      await sendEmail({
        to: normalizedEmail,
        subject: "Verify Your Crypto Market Academy Account",
        text: `Hello ${name}, please verify your email by opening this link: ${verificationLink}`,
        html: `
          <h2>Welcome to Crypto Market Academy!</h2>
          <p>Please verify your email address by clicking below:</p>
          <a href="${verificationLink}">Verify My Email</a>
          <p>This link expires in 24 hours.</p>
        `,
      });
    } catch (emailError) {
      await User.findByIdAndDelete(user._id);
      throw emailError;
    }

    res.status(201).json({
      message: "Registration successful. Please check your email to verify your account.",
    });
  } catch (error) {
    res.status(500).json({
      message: "Registration failed. Please try again.",
    });
  }
};


const verifyEmail = async (req, res) => {
  try {
    const { token, email } = req.query;

    if (!token || !email) {
      return res.status(400).json({
        message: "Invalid verification link",
      });
    }

    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      verificationToken: hashedToken,
      verificationTokenExpiry: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        message: "Verification link is invalid or expired",
      });
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpiry = undefined;

    await user.save();

    res.status(200).json({
      message: "Email verified successfully. You can now log in.",
    });
  } catch (error) {
    res.status(500).json({
      message: "Email verification failed",
    });
  }
};

// forget password

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        message: "Please provide your email address",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
      email: normalizedEmail,
      isVerified: true,
    });

    if (user) {
      const resetToken = crypto.randomBytes(32).toString("hex");

      user.resetPasswordToken = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

      user.resetPasswordExpiry = Date.now() + 15 * 60 * 1000;

      await user.save();

      const resetLink =
        `${process.env.CLIENT_URL}/reset-password?token=${resetToken}&email=${encodeURIComponent(normalizedEmail)}`;

      try {
        await sendEmail({
          to: normalizedEmail,
          subject: "Reset Your Crypto Market Academy Password",
          text: `Reset your password using this link: ${resetLink}. This link expires in 15 minutes.`,
          html: `
            <h2>Password Reset Request</h2>
            <p>Click below to reset your password:</p>
            <a href="${resetLink}">Reset My Password</a>
            <p>This link expires in 15 minutes.</p>
            <p>If you did not request this, ignore this email.</p>
          `,
        });
      } catch (emailError) {
        user.resetPasswordToken = undefined;
        user.resetPasswordExpiry = undefined;
        await user.save();
        throw emailError;
      }
    }

    res.status(200).json({
      message: "If an account exists with this email, a password reset link has been sent.",
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to process your request. Please try again.",
    });
  }
};

// reset password

const resetPassword = async (req, res) => {
  try {
    const { token, email, newPassword } = req.body;

    if (!token || !email || !newPassword) {
      return res.status(400).json({
        message: "Please provide all required information",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters long",
      });
    }

    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      resetPasswordToken: hashedToken,
      resetPasswordExpiry: { $gt: Date.now() },
      isVerified: true,
    });

    if (!user) {
      return res.status(400).json({
        message: "Invalid or expired password reset link",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpiry = undefined;

    await user.save();

    res.status(200).json({
      message: "Password reset successfully. You can now log in.",
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to reset password. Please try again.",
    });
  }
};


// Login User
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Please provide email and password",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

const user = await User.findOne({
  email: normalizedEmail,
});

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    if (user.isVerified === false) {
  return res.status(403).json({
    message: "Please verify your email before logging in",
  });
    }
    

    // Generate username for older accounts
    if (!user.username) {
      const baseUsername =
        user.name.toLowerCase().replace(/[^a-z0-9]/g, "") || "user";

      let username = baseUsername;
      let counter = 1;

      while (await User.findOne({ username })) {
        username = `${baseUsername}${counter}`;
        counter++;
      }

      user.username = username;
      await user.save();
    }

    const token = generateToken(user._id);

    res.status(200).json({
      message: "Login successful",
      token,
     
user: {
  id: user._id,
  name: user.name,
  username: user.username,
  email: user.email,
  role: user.role,
},

    });
  } catch (error) {
    res.status(500).json({
      message: "Login failed",
      error: error.message,
    });
  }
};



// Change User Password
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Please provide current and new password",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "New password must be at least 8 characters",
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Current password is incorrect",
      });
    }

    const isSamePassword = await bcrypt.compare(
      newPassword,
      user.password
    );

    if (isSamePassword) {
      return res.status(400).json({
        message: "New password must be different from current password",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.status(200).json({
      message: "Password changed successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Password change failed",
      error: error.message,
    });
  }
};



// Delete User Account
const deleteAccount = async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        message: "Please provide your current password",
      });
    }

    // Find logged-in user
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Incorrect password",
      });
    }

    // Delete account from MongoDB
    await User.findByIdAndDelete(user._id);

    res.status(200).json({
      message: "Account deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Account deletion failed",
      error: error.message,
    });
  }
};


module.exports = {
  registerUser,
  loginUser,
  deleteAccount,
  changePassword,
  verifyEmail,
  forgotPassword,
  resetPassword,
};