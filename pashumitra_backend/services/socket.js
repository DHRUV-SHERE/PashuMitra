import { Server } from "socket.io";
import env from "../config/env.js";
import auth from "../middleware/auth.js";

const { getCorsOrigins, isProd } = env;
const { verifyToken } = auth;

let io;

// REST handlers emit consultation status events themselves; remember (requestId:status) briefly so the
// legacy client-relayed events for the same change are dropped instead of showing a second toast.
const recentStatus = new Map();
export const markStatusEmitted = (requestId, status) => {
  const now = Date.now();
  recentStatus.set(`${requestId}:${status}`, now);
  for (const [k, t] of recentStatus) if (now - t > 30000) recentStatus.delete(k);
};
const alreadyEmitted = (requestId, status) => {
  const t = requestId ? recentStatus.get(`${requestId}:${status}`) : null;
  return Boolean(t && Date.now() - t < 30000);
};

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: getCorsOrigins(),
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // Handshake auth: client sends { auth: { token } }.
  // Tokenless connections are rejected by default (SOCKET_AUTH_REQUIRED defaults to true); set it to
  // "false" only to tolerate legacy tokenless clients but an INVALID token is always rejected.
  const authRequired = String(process.env.SOCKET_AUTH_REQUIRED || "true").toLowerCase() === "true";
  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) {
      if (authRequired) return next(new Error("Authentication required"));
      return next();
    }
    try {
      socket.user = verifyToken(token);
      next();
    } catch (err) {
      next(new Error("Invalid or expired token"));
    }
  });

  // When authenticated, the socket may only act as its own user (Admins unrestricted)
  const allowed = (socket, ...ids) =>
    !socket.user || socket.user.role === "Admin" || ids.some((id) => id && String(id) === socket.user.id);
  const log = (...a) => { if (!isProd()) console.log(...a); };

  io.on("connection", (socket) => {
    log("New socket connected:", socket.id);

    // User joins their personal notification room
    socket.on("joinUserRoom", (userId) => {
      if (userId && typeof userId === "string" && allowed(socket, userId)) {
        socket.join(userId);
        log(`User ${userId} joined their notification room`);
      }
    });

    // Join chat room for doctor & farmer - FIXED: Consistent room naming
    socket.on("joinRoom", ({ farmerId, doctorId }) => {
      if (farmerId && doctorId && allowed(socket, farmerId, doctorId)) {
        const room = `chat_${doctorId}_${farmerId}`;
        socket.join(room);
        log(`Socket ${socket.id} joined room: ${room}`);
      }
    });

    // Remove the sendMessage listener - backend handles saving via HTTP API only
    // This prevents duplicate saving

    // Consultation request notification
    socket.on("consultationRequest", (data) => {
      const { doctorId, farmerId, date, startTime, doctorName } = data || {};
      if (!doctorId || !allowed(socket, farmerId)) return;
      
      // Notify doctor in their personal room
      socket.to(doctorId).emit("newConsultationRequest", {
        farmerId,
        date,
        startTime,
        doctorName,
        message: "New consultation request received"
      });
    });

    // Consultation approved notification
    socket.on("consultationApproved", (data) => {
      const { requestId, farmerId, doctorId, status } = data || {};
      if (!farmerId || !doctorId || !allowed(socket, doctorId)) return;
      if (alreadyEmitted(requestId, "approved")) return; // server already emitted from the REST handler
      
      // Notify farmer
      socket.to(farmerId).emit("consultationStatusChanged", {
        doctorId,
        status: "approved",
        doctorName: "Doctor",
        message: "Your consultation has been approved"
      });

      // Notify doctor (for consistency)
      socket.to(doctorId).emit("consultationStatusUpdated", {
        requestId,
        status: "approved"
      });
    });

    // Consultation rejected notification
    socket.on("consultationRejected", (data) => {
      const { requestId, farmerId, doctorId, status } = data || {};
      if (!farmerId || !doctorId || !allowed(socket, doctorId)) return;
      if (alreadyEmitted(requestId, "rejected")) return; // server already emitted from the REST handler
      
      // Notify farmer
      socket.to(farmerId).emit("consultationStatusChanged", {
        doctorId,
        status: "rejected",
        doctorName: "Doctor",
        message: "Your consultation has been rejected"
      });

      // Notify doctor (for consistency)
      socket.to(doctorId).emit("consultationStatusUpdated", {
        requestId,
        status: "rejected"
      });
    });

    socket.on("disconnect", () => {
      log("Socket disconnected:", socket.id);
    });
  });

  return io;
};

// Getter to use io elsewhere
export const getIO = () => {
  if (!io) throw new Error("Socket.io not initialized!");
  return io;
};

// Safe emit to a user's personal room (room name = User _id string). Never throws.
export const emitToUser = (userId, event, payload) => {
  try {
    if (!io || !userId) return false;
    io.to(String(userId)).emit(event, payload);
    return true;
  } catch (_) {
    return false;
  }
};
