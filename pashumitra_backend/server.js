import "./config/loadEnv.js"; // loads + validates .env (fails fast)
import express from "express";
import mongoose from "mongoose";
import http from "http";
import helmet from "helmet";
import compression from "compression";
import cors from "cors";
import connectDB from "./config/db.js";
import env from "./config/env.js";
import auth from "./middleware/auth.js";
import sanitizeMw from "./middleware/sanitize.js";
import rateLimits from "./middleware/rateLimit.js";
import Admin from "./models/Common/Admin.js";
import { initSocket } from "./services/socket.js";

const { protect, requireRole } = auth;
const { sanitize } = sanitizeMw;
const { authLimiter, apiLimiter } = rateLimits;
const { isProd, getCorsOrigins } = env;

// Keep production logs quiet: silence console.log (warn/error/info are kept)
if (isProd()) console.log = () => {};

import userRoutes from "./routes/userRoutes.js";
import scheduleRoutes from "./routes/Doctor/scheduleRoutes.js";
import postRoutes from "./routes/Common/PostRoutes.js";
import docBlogRoutes from "./routes/Common/BlogRoutes.js";  
import campaignRoutes from "./routes/Common/CampaignRoutes.js";
import campaignRegistrationRoutes from "./routes/Farmer/campaignRegistrationRoutes.js";
import queryRoutes from "./routes/Common/QueryRoutes.js";
import chatRoutes from "./routes/Common/ChatRoutes.js"
import "./services/campaignCron.js";
import "./services/inventoryCron.js";
import "./services/reminderCron.js";
import DashboardRoutes from "./routes/Common/DashboardRoutes.js"
import consultationRoutes from "./routes/Common/ConsultationRoutes.js";
import Notification from "./routes/Common/NotificationRoutes.js";
import medicineListRoutes from "./routes/MedicalStore/medicineListRoutes.js"; // Add this
import medicineRoutes from "./routes/MedicalStore/medicineRoutes.js";
import MedicalscheduleRoutes from "./routes/MedicalStore/scheduleRoutes.js";
import UserVerificationRoutes from "./routes/Common/userVerificationRoutes.js";
import GetStoreRoutes from "./routes/Farmer/GetStoreRoutes.js";
import communityMedicineRoutes from "./routes/MedicalStore/communityMedicineRoutes.js";
import CommunityMedicineOrderRoute from "./routes/MedicalStore/communityMedicineOrderRoute.js";
import medicineOrderRoutes from "./routes/MedicalStore/MedicineOrderRoute.js";
import storeTransferRoutes from "./routes/MedicalStore/getStoreRoute.js";

// Admin Routes
import adminUserVerificationRoutes from "./routes/Admin/UserVerification_Admin.js";
import AdminUserRoute from "./routes/Admin/AdminUserRoute.js";
import adminNotificationRoutes from "./routes/Admin/NotificationRoute_Admin.js";
import adminAuthRoutes from "./routes/Admin/AdminAuth.js";
import adminMedicineVerificationRoutes from "./routes/Admin/MedicineVerification_Admin.js";
import adminOrderRoutes from "./routes/Admin/AdminOrderRoute.js";
import adminModerationRoutes from "./routes/Admin/ContentModeration.js";
import reviewRoutes from "./routes/Common/ReviewRoutes.js";
import animalRoutes from "./routes/Farmer/animalRoutes.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.set("trust proxy", 1); // Render / reverse proxy
app.disable("x-powered-by");

connectDB().then(seedAdmin);

// Optional bootstrap: create the first admin from ADMIN_EMAIL + ADMIN_PASSWORD if none exists
async function seedAdmin() {
  try {
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;
    if ((await Admin.countDocuments()) > 0) return;
    await Admin.create({ email: ADMIN_EMAIL.trim(), password: ADMIN_PASSWORD });
    console.info("Seeded initial admin account from ADMIN_EMAIL / ADMIN_PASSWORD");
  } catch (err) {
    console.error("Admin seed failed:", err.message);
  }
}

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(compression());

const allowedOrigins = getCorsOrigins();
app.use(
  cors({
    origin: (origin, cb) => {
      // no Origin header = curl / server-to-server / same-origin: allow
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(null, false);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(sanitize);

// In production, never leak internals (err.message / stack) in 5xx JSON bodies
if (isProd()) {
  app.use((req, res, next) => {
    const json = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 500 && body && typeof body === "object" && !Array.isArray(body)) {
        const { error, err, details, stack, trace, ...rest } = body;
        body = rest;
      }
      return json(body);
    };
    next();
  });
} else {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl}`);
    next();
  });
}

// Cheap health check (no DB access)
app.get("/api/health", (req, res) => {
  res.json({ status: "Server is running", timestamp: new Date().toISOString(), port: PORT });
});

// Keep-alive: pings MongoDB so Atlas counts it as activity (called by the scheduled GitHub Action)
app.get("/api/keepalive", async (req, res) => {
  try {
    await mongoose.connection.db.admin().ping();
    res.json({ status: "ok", db: "up", timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ status: "degraded", db: "down" });
  }
});

// Rate limits
app.use("/api", apiLimiter);
app.use("/api/admin/auth/login", authLimiter);

// ---- Public routes (no token): signup, login, forgot/reset password -> handled inside userRoutes
app.use("/api/users", userRoutes);
// Contact form POST is public; GET (list) is admin-only inside QueryRoutes
app.use("/api/query", queryRoutes);
// Document file download is opened in a new browser tab (cannot send headers) -> public
const docsAuthGate = (req, res, next) =>
  req.method === "GET" && /^\/[^/]+\/download$/.test(req.path) ? next() : protect(req, res, next);

// ---- Admin: login is public; everything else under /api/admin requires an Admin token
app.use("/api/admin/auth", adminAuthRoutes);
app.use("/api/admin", protect, requireRole("Admin"));
app.use("/api/admin/verification", adminUserVerificationRoutes);
app.use("/api/admin", AdminUserRoute);
app.use("/api/admin/notifications", adminNotificationRoutes);
app.use("/api/admin/communitymedicines", adminMedicineVerificationRoutes);
app.use("/api/admin/orders", adminOrderRoutes);
app.use("/api/admin/moderation", adminModerationRoutes);

// ---- Authenticated routes (any logged-in role; finer rules live in each router)
app.use("/api/verification", protect, UserVerificationRoutes);
app.use("/api/schedules", protect, scheduleRoutes);
app.use("/api/posts", protect, postRoutes);
app.use("/api/docs", docsAuthGate, docBlogRoutes);
app.use("/api/campaigns", protect, campaignRoutes);
app.use("/api/reviews", protect, reviewRoutes);
app.use("/api/animals", protect, animalRoutes);
app.use("/api/campaign-registrations", protect, campaignRegistrationRoutes);
app.use("/api/chat", protect, chatRoutes);
app.use("/api/dashboard", protect, DashboardRoutes);
app.use("/api/consultations", protect, consultationRoutes);
app.use("/api/notifications", protect, Notification);
app.use("/api/medicine-list", protect, medicineListRoutes);
app.use("/api/medicines", protect, medicineRoutes);
app.use("/api/MedicalscheduleRoutes", protect, MedicalscheduleRoutes);
app.use("/api/stores", protect, GetStoreRoutes);
app.use("/api/community-medicines", protect, communityMedicineRoutes);
app.use("/api/community-medicine-orders", protect, CommunityMedicineOrderRoute);
app.use("/api/medicine-orders", protect, medicineOrderRoutes);
app.use("/api/store-transfer", protect, storeTransferRoutes);

// 404 for unknown routes
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Central error handler
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  let status = err.status || err.statusCode || 500;
  let message = "Internal server error";
  if (err.type === "entity.parse.failed") { status = 400; message = "Invalid JSON body"; }
  else if (err.type === "entity.too.large") { status = 413; message = "Request body too large"; }
  else if (err.name === "MulterError") {
    status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    message = err.code === "LIMIT_FILE_SIZE" ? "File too large" : "Invalid file upload";
  } else if (status < 500) message = err.message || "Bad request";
  if (status >= 500) console.error("Unhandled error:", err);
  res.status(status).json({ message, ...(!isProd() && status >= 500 ? { error: err.message } : {}) });
});

process.on("unhandledRejection", (reason) => console.error("Unhandled promise rejection:", reason));

const server = http.createServer(app);
initSocket(server);

server.listen(PORT, () => {
  console.info(`Server with WebSocket running on port ${PORT}`);
});

const shutdown = (signal) => {
  console.info(`${signal} received, shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 10000).unref();
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
