
const Message = require("../models/Message");
const mongoose = require("mongoose");

// Generate consistent conversation ID
const getConversationId = (user1, user2) => {
  return [String(user1), String(user2)].sort().join("_");
};

// Get messages between two users
const getMessages = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const conversationId = getConversationId(currentUserId, userId);

    const messages = await Message.find({ conversationId })
      .populate("sender", "name email profilePicture")
      .populate("receiver", "name email profilePicture")
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: messages.length,
      messages,
    });
  } catch (error) {
    console.error("Get messages error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch messages",
    });
  }
};

// Send new message
const sendMessage = async (req, res) => {
  try {
    const { receiver, message, messageType = "text", attachment } = req.body;
    const sender = req.user._id;

    if (!receiver || !mongoose.Types.ObjectId.isValid(receiver)) {
      return res.status(400).json({
        success: false,
        message: "Valid receiver ID is required",
      });
    }

    if (!["text", "image", "file", "audio", "video"].includes(messageType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message type",
      });
    }

    if (messageType === "text" && !message?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message cannot be empty",
      });
    }

    if (String(sender) === String(receiver)) {
      return res.status(400).json({
        success: false,
        message: "You cannot send a message to yourself",
      });
    }

    const receiverExists = await mongoose.model("User").exists({
      _id: receiver,
      isActive: true,
    });

    if (!receiverExists) {
      return res.status(404).json({
        success: false,
        message: "Receiver not found",
      });
    }

    const conversationId = getConversationId(sender, receiver);

    const newMessage = await Message.create({
      sender,
      receiver,
      conversationId,
      message: message?.trim() || "",
      messageType,
      attachment,
    });

    const populatedMessage = await Message.findById(newMessage._id)
      .populate("sender", "name email profilePicture")
      .populate("receiver", "name email profilePicture");

    return res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: populatedMessage,
    });
  } catch (error) {
    console.error("Send message error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to send message",
    });
  }
};

// Get single message
const getMessageById = async (req, res) => {
  try {
    const { messageId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID",
      });
    }

    const message = await Message.findOne({
      _id: messageId,
      $or: [
        { sender: req.user._id },
        { receiver: req.user._id },
      ],
    })
      .populate("sender", "name email profilePicture")
      .populate("receiver", "name email profilePicture");

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: message,
    });
  } catch (error) {
    console.error("Get message error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch message",
    });
  }
};

// Update message
const updateMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { message } = req.body;

    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID",
      });
    }

    if (!message?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message cannot be empty",
      });
    }

    const updatedMessage = await Message.findOneAndUpdate(
      {
        _id: messageId,
        sender: req.user._id,
        isDeleted: false,
        messageType: "text",
      },
      {
        $set: {
          message: message.trim(),
          isEdited: true,
          editedAt: new Date(),
        },
      },
      { new: true, runValidators: true }
    );

    if (!updatedMessage) {
      return res.status(404).json({
        success: false,
        message: "Message not found or you cannot edit it",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Message updated successfully",
      data: updatedMessage,
    });
  } catch (error) {
    console.error("Update message error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update message",
    });
  }
};

// Delete message (soft delete)
const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID",
      });
    }

    const deletedMessage = await Message.findOneAndUpdate(
      {
        _id: messageId,
        sender: req.user._id,
        isDeleted: false,
      },
      {
        $set: {
          isDeleted: true,
          message: "This message was deleted",
          attachment: {
            url: null,
            fileName: null,
            fileSize: null,
          },
        },
      },
      { new: true }
    );

    if (!deletedMessage) {
      return res.status(404).json({
        success: false,
        message: "Message not found or already deleted",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Message deleted successfully",
      data: deletedMessage,
    });
  } catch (error) {
    console.error("Delete message error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete message",
    });
  }
};

// Mark message as read
const markAsRead = async (req, res) => {
  try {
    const { messageId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID",
      });
    }

    const message = await Message.findOneAndUpdate(
      {
        _id: messageId,
        receiver: req.user._id,
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
      { new: true }
    );

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Unread message not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Message marked as read",
      data: message,
    });
  } catch (error) {
    console.error("Mark as read error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to mark message as read",
    });
  }
};

// Get all conversations
const getConversations = async (req, res) => {
  try {
    const currentUserId = req.user._id;

    const conversations = await Message.aggregate([
      {
        $match: {
          $or: [
            { sender: currentUserId },
            { receiver: currentUserId },
          ],
        },
      },
      {
        $sort: { createdAt: -1 },
      },
      {
        $group: {
          _id: "$conversationId",
          lastMessage: { $first: "$$ROOT" },
          updatedAt: { $first: "$createdAt" },
        },
      },
      {
        $sort: { updatedAt: -1 },
      },
    ]);

    return res.status(200).json({
      success: true,
      count: conversations.length,
      conversations,
    });
  } catch (error) {
    console.error("Get conversations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch conversations",
    });
  }
};

module.exports = {
  getMessages,
  sendMessage,
  getMessageById,
  updateMessage,
  deleteMessage,
  markAsRead,
  getConversations,
};
