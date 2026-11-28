// services/notify.js
// notifyUsers({ userIds, type, title, message, data }) - persists ONE Notification and pushes it live
// to each user's Socket.IO room (room name = User _id string) - the live emit happens in the Notification
// model post-save hook so every creation path gets it. Never throws.
// Import: ESM `import { notifyUsers } from "../services/notify.js"` / CJS `const { notifyUsers } = require("../services/notify")`.
import mongoose from "mongoose";
import Notification from "../models/Common/notificationModel.js";

export async function notifyUsers({ userIds, type = "info", title, message, data } = {}) {
  try {
    const ids = [...new Set(
      (Array.isArray(userIds) ? userIds : [userIds])
        .filter(Boolean)
        .map((u) => String(u && u._id ? u._id : u))
        .filter((u) => mongoose.Types.ObjectId.isValid(u))
    )];
    if (!ids.length || !title || !message) return null;

    const doc = await Notification.create({
      userIds: ids,
      type,
      title: String(title).slice(0, 200),
      message: String(message).slice(0, 1000),
      ...(data !== undefined ? { data } : {}),
    });

    return doc;
  } catch (err) {
    console.error("notifyUsers failed:", err.message);
    return null;
  }
}

export default notifyUsers;
