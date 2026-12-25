
const socketHandler = (io) => {
  // Track connected users
  const onlineUsers = new Map();

  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    // User joins application
    socket.on("join_user", (userId) => {
      if (!userId) return;

      const id = String(userId);

      socket.userId = id;

      if (!onlineUsers.has(id)) {
        onlineUsers.set(id, new Set());
      }

      onlineUsers.get(id).add(socket.id);

      // Join personal room
      socket.join(id);

      // Broadcast online status
      io.emit("user_status", {
        userId: id,
        status: "online",
      });

      console.log(`User ${id} is online`);
    });

    // Join chat room
    socket.on("join_room", (roomId) => {
      if (!roomId) return;

      socket.join(String(roomId));

      console.log(`Socket ${socket.id} joined room ${roomId}`);
    });

    // Leave chat room
    socket.on("leave_room", (roomId) => {
      if (!roomId) return;

      socket.leave(String(roomId));

      console.log(`Socket ${socket.id} left room ${roomId}`);
    });

    // Send message
    socket.on("send_message", (messageData) => {
      if (!messageData) return;

      const { roomId, senderId, receiverId, message } = messageData;

      if (!senderId || !receiverId || !message?.trim()) {
        return;
      }

      const newMessage = {
        ...messageData,
        message: message.trim(),
        createdAt: new Date(),
      };

      // Send to chat room if roomId exists
      if (roomId) {
        io.to(String(roomId)).emit("receive_message", newMessage);
      } else {
        // Otherwise send to sender and receiver personal rooms
        io.to(String(receiverId)).emit("receive_message", newMessage);
        io.to(String(senderId)).emit("receive_message", newMessage);
      }

      console.log("Message delivered");
    });

    // Typing indicator
    socket.on("typing", ({ receiverId, senderId }) => {
      if (!receiverId || !senderId) return;

      io.to(String(receiverId)).emit("user_typing", {
        userId: String(senderId),
      });
    });

    // Stop typing
    socket.on("stop_typing", ({ receiverId, senderId }) => {
      if (!receiverId || !senderId) return;

      io.to(String(receiverId)).emit("user_stop_typing", {
        userId: String(senderId),
      });
    });

    // Disconnect
    socket.on("disconnect", () => {
      const userId = socket.userId;

      if (userId && onlineUsers.has(userId)) {
        const userSockets = onlineUsers.get(userId);

        userSockets.delete(socket.id);

        // Mark offline only when all their connections disconnect
        if (userSockets.size === 0) {
          onlineUsers.delete(userId);

          io.emit("user_status", {
            userId,
            status: "offline",
          });
        }
      }

      console.log("User disconnected:", socket.id);
    });
  });
};

module.exports = socketHandler;
