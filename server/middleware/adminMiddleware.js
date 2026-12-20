
// Middleware to allow access only to authenticated admins
const admin = (req, res, next) => {
  // Check whether the logged-in user has admin role
  if (req.user && req.user.role === "admin") {
    return next();
  }

  // Reject access for normal users and unauthenticated requests
  return res.status(403).json({
    success: false,
    message: "Access denied. Admin privileges required.",
  });
};

module.exports = admin;
