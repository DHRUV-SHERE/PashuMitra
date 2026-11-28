// models/Common/notificationModel.js
import mongoose from "mongoose";
import { getIO } from "../../services/socket.js";

const notificationSchema = new mongoose.Schema({
  userIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: {
    type: String,
    enum: [
      "consultation", "info", "alert", "important", "medicine_order",
      "campaign", "post", "review", "verification", "inventory", "reminder", "system",
    ],
    default: "info",
  },
  isReadBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  // Free-form payload (ids, deep-link hints, dedupe keys) set by services/notify.js
  data: { type: mongoose.Schema.Types.Mixed },
  metadata: {
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "CommunityMedicineOrder" },
    type: { type: String },
    farmerName: { type: String },
    medicineName: { type: String },
    storeName: { type: String },
    quantity: { type: Number }
  }
}, { timestamps: true });

notificationSchema.index({ userIds: 1, createdAt: -1 });

// Live push: every newly created notification (via notifyUsers or a direct save/create) is emitted
// as a 'notification' event to each recipient's room. Never throws.
notificationSchema.pre("save", function (next) {
  this.$locals.wasNew = this.isNew;
  next();
});
notificationSchema.post("save", function (doc) {
  if (!doc.$locals.wasNew) return;
  try {
    const io = getIO();
    const payload = {
      id: String(doc._id),
      type: doc.type,
      title: doc.title,
      message: doc.message,
      createdAt: doc.createdAt,
      data: doc.data || null,
    };
    (doc.userIds || []).forEach((u) => io.to(String(u)).emit("notification", payload));
  } catch (_) {
    /* socket not initialised */
  }
});

export default mongoose.model("Notification", notificationSchema);
