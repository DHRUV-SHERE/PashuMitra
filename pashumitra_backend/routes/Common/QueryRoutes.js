import express from "express";
import emailService from "../../services/emailService.js";
import dotenv from "dotenv";
import Contact from "../../models/Common/queryModel.js"; // your mongoose model
import auth from "../../middleware/auth.js";
import sanitizeUtils from "../../middleware/sanitize.js";
import rateLimits from "../../middleware/rateLimit.js";
const { protect, requireRole } = auth;
const { sendContactEmail } = emailService;
const { formLimiter } = rateLimits;

dotenv.config();
const router = express.Router();

router.get("/", protect, requireRole("Admin"), async (req, res) => {
  try {
    const filter = ["pending", "resolved"].includes(req.query.status) ? { status: req.query.status } : {};
    const contacts = await Contact.find(filter).sort({ createdAt: -1 }).limit(Math.min(parseInt(req.query.limit, 10) || 500, 500));
    res.status(200).json({ success: true, data: contacts });
  } catch (error) {
    console.error("❌ Error fetching contacts:", error.message);
    res.status(500).json({ success: false, message: "Failed to fetch contacts" });
  }
});

router.post("/", formLimiter, async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body || {}; // ✅ add subject
    const isStr = (v) => typeof v === "string";
    if (![name, email, subject, message].every((v) => isStr(v) && v.trim()) || (phone !== undefined && phone !== null && !isStr(phone) && typeof phone !== "number")) {
      return res.status(400).json({ success: false, message: "Name, email, subject and message are required" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ success: false, message: "A valid email is required" });
    }

    // Save in DB
    const newContact = new Contact({ name, email, phone, subject, message }); // ✅ include subject
    await newContact.save();

    // Notify admin via the shared email service (Brevo API, or SMTP fallback in dev)
    // Best effort: the message is already stored, so an email failure must not fail the request
    let emailSent = true;
    try {
      await sendContactEmail({ name, email, phone, subject, message });
    } catch (mailErr) {
      emailSent = false;
      console.error("Contact email failed:", mailErr.message);
    }

    res.status(200).json({ success: true, emailSent, message: emailSent ? "Contact saved & email sent!" : "Contact saved" });
  } catch (error) {
    console.error("❌ Error:", error.message);
    res.status(500).json({ success: false, message: "Failed to process contact form" });
  }
});

export default router;
