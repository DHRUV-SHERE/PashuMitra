import express from "express";
import Notification from "../../models/Common/notificationModel.js";
import User from "../../models/UserModel.js";
const router = express.Router();

// ✅ Correct role mapping: frontend -> DB
const roleMap = {
  farmers: "Farmer",
  doctors: "Doctor",
  stores: "MedicalStore", // Changed from "Store" to "MedicalStore"
};

router.post("/send", async (req, res) => {
  const { title, message, type, role } = req.body;

  if (typeof title !== "string" || !title.trim() || typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ message: "Title and message are required" });
  }

  const allowedTypes = Notification.schema.path("type").enumValues;
  if (type !== undefined && !allowedTypes.includes(type)) {
    return res.status(400).json({ message: `Invalid type. Allowed: ${allowedTypes.join(", ")}` });
  }

  try {
    let users;

    if (!role || role === "all") {
      users = await User.find().select("_id"); // all users
    } else {
      const dbRole = roleMap[role]; // map frontend role to DB role
      if (!dbRole) return res.status(400).json({ message: "Invalid role selected" });

      users = await User.find({ role: dbRole }).select("_id");
    }

    if (!users.length) return res.status(404).json({ message: "No users found for this role" });

    const notification = new Notification({
      userIds: users.map(u => u._id),
      title: title.trim(),
      message: message.trim(),
      type: type || "info",
      isReadBy: [],
    });

    await notification.save();

    res.json({ message: `Notification sent to ${users.length} users` });
  } catch (err) {
    console.error("Error sending notification:", err);
    res.status(500).json({ error: err.message });
  }
});

// ✅ Get all notifications (admin view)
router.get("/", async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 200, 1), 500);
    const notes = await Notification.find().sort({ createdAt: -1 }).limit(limit);
    res.json(notes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ Delete a notification
router.delete("/:id", async (req, res) => {
  try {
    await Notification.findByIdAndDelete(req.params.id);
    res.json({ message: "Notification deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ Mark a notification as read
router.put("/:id/read", async (req, res) => {
  try {
    const note = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );
    res.json(note);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;