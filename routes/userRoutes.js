
const express = require("express");
const router = express.Router();

const {
  getAllUsers,
  getUserById,
  searchUsers,
  updateUserProfile,
  getCurrentUser,
} = require("../controllers/userController");

const { protect } = require("../middleware/authMiddleware");

// Authentication required for all routes
router.use(protect);

// Get current logged-in user
router.get("/me", getCurrentUser);

// Search users
router.get("/search", searchUsers);

// Get all users
router.get("/", getAllUsers);

// Get user by ID
router.get("/:userId", getUserById);

// Update user profile
router.put("/:userId", updateUserProfile);

module.exports = router;
