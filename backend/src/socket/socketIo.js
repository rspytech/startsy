// Real-time chat over Socket.IO. Phones connect, register who they are, and then
// send/receive private and group messages instantly. Messages are also saved to MongoDB,
// and a push notification is sent when needed.
//
// Security (2026-12-10): a connection only counts as a person when it brings a valid login token
// (handshake auth.token, an Authorization header or ?token=). Every event uses THAT person as the sender:
// the ids the client sends are ignored, so nobody can read another person's messages or post as them,
// and only community members can join or write in a community chat. Connections without a token are
// still accepted (the current app opens one and sends nothing useful), but their events do nothing.

import { Server } from "socket.io";
import mongoose from "mongoose";
import { Conversation } from "../models/conversation.model.js";
import { Message } from "../models/message.model.js";
import { User } from "../models/user.model.js";
import sendNotification from "../utils/sendNotification.js";
import { corsOrigin } from "../middleware/security.middleware.js";
import { canSeeCommunity } from "../utils/communityAccess.js";
import { userIdFromAccessToken } from "../utils/tokens.js";

// Puts the logged-in person's id on socket.data.userId (or nothing). Never refuses the connection.
const identify = (socket, next) => {
    const h = socket.handshake || {};
    socket.data.userId = userIdFromAccessToken(h.auth?.token || h.headers?.authorization || h.query?.token);
    next();
};

// Members of a community chat (same rule as the HTTP routes, see utils/communityAccess.js).
export const isCommunityMember = async (communityId, userId) =>
    !!userId && canSeeCommunity(await User.findById(userId).select("userName communityList").lean(), communityId);
const userSocketMap = {}; // Mapping of user IDs to their socket IDs
let io;

export const configureSocketIO = (server) => {
    io = new Server(server, {
        cors: {
            origin: corsOrigin, // same allow-list as the API; the app sends no Origin
        },
    });
    io.use(identify);
    const chatScreen = io.of("/chatScreen");
    chatScreen.use(identify);

    chatScreen.on("connection", (socket) => {
        console.log("User connected:", socket.id);

        // Register the user and deliver pending messages
        socket.on("registerUser", async ({ receiverId } = {}) => {
            const senderId = socket.data.userId;
            if (!senderId) return;
            userSocketMap[senderId] = socket.id;
            console.log(`User ${senderId} registered with socket ID ${socket.id}`);

            // Fetch pending messages. try/catch: an error here (e.g. a bad id) used to crash the whole server.
            try {
                const pendingMessages = await Message.find({ receiverId, senderId, status: "pending" });
                pendingMessages.forEach((msg) => {
                    socket.emit("privateMessage", {
                        senderId: msg.senderId,
                        message: msg.message,
                        timestamp: msg.createdAt,
                    });

                    // Mark as delivered
                    msg.status = "delivered";
                    msg.save().catch((error) => console.error("Error marking message delivered:", error.message));
                });
            } catch (error) {
                console.error("Error delivering pending messages:", error.message);
            }
        });

        // Handle private messages
        socket.on("privateMessage", async ({ receiverId, message } = {}) => {
            const senderId = socket.data.userId;
            if (!senderId || !mongoose.isValidObjectId(receiverId) || String(receiverId) === String(senderId)) return;
            try {
                // Find or create conversation
                let conversation = await Conversation.findOne({
                    members: { $all: [senderId, receiverId] },
                    isGroup: false,
                }).select("-messages");
                var userName = await User.findOne({ _id: senderId }).select("userName profilePhoto");
                var userNameForNotification = userName.userName;
                var pfp = userName.profilePhoto;

                // console.log(receiverId, "yeh yogesh hona chiaye");

                var receiverIdToken = await User.findOne({ _id: receiverId }).select("notificationToken");

                if (!conversation) {
                    conversation = await Conversation.create({
                        members: [senderId, receiverId],
                        isGroup: false,
                    });
                }

                // Save message
                const receiverSocketId = userSocketMap[receiverId];

                var isRead;
                if (receiverSocketId) {
                    isRead = true;
                } else {
                    isRead = false;
                }

                if (!receiverSocketId) {
                    var response = await sendNotification(
                        receiverIdToken.notificationToken,
                        `${userNameForNotification} sent you a message`,
                        message
                    );
                    console.log(response, "response from notification");
                }
                const newMessage = await Message.create({ senderId, message, receiverId, isRead });

                // add the message without loading the whole message list (it grows with every message)

                await Conversation.updateOne(

                    { _id: conversation._id },

                    { $push: { messages: newMessage._id }, $set: { lastMessage: newMessage._id } }

                );

                // Deliver message
                if (receiverSocketId) {
                    io.to(receiverSocketId).emit("ShuffleChatList", { senderId, message });
                    chatScreen.to(receiverSocketId).emit("privateMessage", newMessage);
                } else {
                    console.log(`User ${receiverId} is offline. Message stored in DB.`);
                }
            } catch (error) {
                console.error("Error handling privateMessage:", error.message);
            }
        });

        socket.on("joinGroup", async ({ groupId } = {}) => {
            const userId = socket.data.userId;
            if (!userId) return;
            try {
                if (!(await isCommunityMember(groupId, userId))) {
                    socket.emit("error", { message: "Group not found" });
                    return;
                }
                userSocketMap[userId] = socket.id;
                const conversation = await Conversation.findOne({
                    communityId: groupId,
                    isGroup: true,
                }).select("-messages"); // save() below only writes the members list

                if (!conversation) {
                    socket.emit("error", { message: "Group not found" });
                    return;
                }

                if (!conversation.members.some((m) => String(m) === String(userId))) {
                    conversation.members.push(userId);
                    await conversation.save();
                }

                socket.join(groupId);

                console.log(`User ${userId} joined group ${groupId}`);

                // Agar info dalna ho to ki this user joined the group
                // socket.to(groupId).emit("userJoined", { userId, groupId });
            } catch (error) {
                console.error("Error joining group:", error.message);
                socket.emit("error", { message: "Failed to join group" });
            }
        });

        // Handle group messages
        socket.on("groupMessage", async ({ groupId, message } = {}) => {
            const senderId = socket.data.userId;
            if (!senderId || !(await isCommunityMember(groupId, senderId).catch(() => false))) return;
            // console.log("hi");

            try {
                const conversation = await Conversation.findOne({ communityId: groupId, isGroup: true }).select("-messages");

                if (!conversation) {
                    console.error("Group not found");
                    return;
                }

                // Save group message

                const newMessage = await Message.create({ senderId, message, groupId });
                const pfp = await User.findById(senderId).select("profilePhoto userName");

                const profilePhoto = pfp.profilePhoto;
                newMessage.senderId = pfp; // Set senderId in the message object
                console.log(newMessage);

                var obj = {
                    ...newMessage,
                };

                console.log(obj);

                // console.log({newMessage , profilePhoto});

                // add the message without loading the whole message list (it grows with every message)

                await Conversation.updateOne(

                    { _id: conversation._id },

                    { $push: { messages: newMessage._id }, $set: { lastMessage: newMessage._id } }

                );

                // Emit to group
                chatScreen.to(groupId).emit("groupMessage", { data1: newMessage, pfp: profilePhoto });

                var allUsersInCommunity = conversation.members;
                var rec2 = await User.findOne({ _id: senderId }).select("userName");
                var userNameForNotification = rec2.userName;

                // Push to every offline member at once: one database trip, notifications sent in parallel
                const offlineMembers = allUsersInCommunity.filter(
                    (items) => items != senderId && !userSocketMap[items.toString()]
                );
                const receivers = await User.find({ _id: { $in: offlineMembers } }).select("notificationToken");
                await Promise.allSettled(
                    receivers.map((receiver) =>
                        sendNotification(receiver.notificationToken, `${userNameForNotification} sent a message`, message)
                    )
                );
            } catch (error) {
                console.error("Error handling groupMessage:", error.message);
            }
        });

        socket.on("leaveGroup", ({ groupId }) => {
            socket.leave(groupId);
            socket.to(groupId).emit("userLeft", { userId: socket.userId, groupId });
        });

        // Handle disconnection
        socket.on("disconnect", () => {
            for (const userId in userSocketMap) {
                if (userSocketMap[userId] === socket.id) {
                    delete userSocketMap[userId];
                    break;
                }
            }
            console.log("User disconnected:", socket.id);
        });
    });

    io.on("connection", (socket) => {
        console.log("User connected of global socket:", socket.id);
        socket.on("registerUser", () => {
            const id = socket.data.userId; // the id the client sends is ignored
            if (!id) return;
            userSocketMap[id] = socket.id;
            console.log(`User ${id} registered with socket ID ${socket.id}`);
        });
    });

    return io;
};

// Utility function to get a user's socket ID
export const getReceiverSocketId = (userId) => {
    return userSocketMap[userId];
};

export const getSocketInstance = () => {
    if (!io) {
        throw new Error("Socket.IO is not initialized");
    }
    return io;
};
