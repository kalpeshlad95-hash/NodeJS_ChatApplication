
const express = require("express");
const router = express.Router();

const {
  getMessages,
  sendMessage,
  getMessageById,
  updateMessage,
  deleteMessage,
  markAsRead,
  getConversations,
} = require("../controllers/messageController");

const { protect } = require("../middleware/authMiddleware");

// All message routes require authentication
router.use(protect);

// Get all conversations
router.get("/conversations", getConversations);

// Get messages with a particular user
router.get("/:userId", getMessages);

// Get a single message
router.get("/details/:messageId", getMessageById);

// Send a new message
router.post("/", sendMessage);

// Update a message
router.put("/:messageId", updateMessage);

// Delete a message
router.delete("/:messageId", deleteMessage);

// Mark message as read
router.patch("/:messageId/read", markAsRead);

module.exports = router;
