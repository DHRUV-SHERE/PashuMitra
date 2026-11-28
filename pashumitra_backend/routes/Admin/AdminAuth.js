// routes/adminAuth.js
const express = require("express");
const bcrypt = require("bcrypt");
const router = express.Router();
const Admin = require("../../models/Common/Admin");
const { protect, requireRole, signToken } = require("../../middleware/auth");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Public: admin login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
      return res.status(400).json({ success: false, message: "Email and password required" });
    }
    const admin = await Admin.findOne({ email: email.trim() }).collation({ locale: "en", strength: 2 });
    let ok = false;
    if (admin) {
      if (Admin.isHashed(admin.password)) {
        ok = await bcrypt.compare(password, admin.password);
      } else if (admin.password === password) {
        // Legacy plaintext password: transparently migrate to bcrypt (pre-save hook hashes it)
        ok = true;
        admin.password = password;
        await admin.save();
      }
    }
    if (!ok) {
      // Server-side log only (never sent to the client): helps tell "no such admin" from "wrong password"
      console.warn(`Admin login failed: ${admin ? (Admin.isHashed(admin.password) ? "password mismatch (hashed)" : "password mismatch (legacy plaintext)") : "no admin with that email"}`);
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    const token = signToken(admin._id, "Admin");
    res.json({ success: true, message: "Login successful", token });
  } catch (err) {
    console.error("Admin login error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// Everything below requires an authenticated Admin
router.use(protect, requireRole("Admin"));

// ✅ Create admin
router.post("/create", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
      return res.status(400).json({ success: false, message: "Email and password required" });
    }
    if (!EMAIL_RE.test(email.trim())) return res.status(400).json({ success: false, message: "A valid email is required" });
    if (password.length < 8) return res.status(400).json({ success: false, message: "Password must be at least 8 characters long" });

    const exists = await Admin.findOne({ email: email.trim() });
    if (exists) return res.status(409).json({ success: false, message: "Admin already exists" });

    const newAdmin = new Admin({ email: email.trim(), password });
    await newAdmin.save();
    res.json({ success: true, message: "New admin created successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ✅ List all admins
router.get("/list", async (req, res) => {
  try {
    const admins = await Admin.find({}, "email");
    res.json({ success: true, admins });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ✅ Remove admin
router.delete("/remove", async (req, res) => {
  try {
    const { email } = req.body || {};
    if (typeof email !== "string" || !email) return res.status(400).json({ success: false, message: "Email required" });
    const deleted = await Admin.findOneAndDelete({ email });
    if (!deleted) return res.status(404).json({ success: false, message: "Admin not found" });

    res.json({ success: true, message: "Admin removed successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

module.exports = router;
