// routes/adminAuth.js
const express = require("express");
const bcrypt = require("bcrypt");
const router = express.Router();
const Admin = require("../../models/Common/Admin");
const { protect, requireRole, signToken } = require("../../middleware/auth");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128; // bcrypt only uses the first 72 bytes; cap to avoid silly payloads
const ci = { locale: "en", strength: 2 }; // case-insensitive email matching (same as login)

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

// Who am I (shows the signed-in email on the Settings page)
router.get("/me", async (req, res) => {
  try {
    const admin = await Admin.findById(req.user.id, "email");
    if (!admin) return res.status(404).json({ success: false, message: "Admin account not found" });
    res.json({ success: true, admin: { id: admin._id, email: admin.email } });
  } catch (err) {
    console.error("Admin me error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// Change own password: { currentPassword, newPassword }
router.put("/change-password", async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== "string" || typeof newPassword !== "string" || !currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: "Current and new password are required" });
    }
    if (newPassword.length < MIN_PASSWORD) {
      return res.status(400).json({ success: false, message: `New password must be at least ${MIN_PASSWORD} characters long` });
    }
    if (newPassword.length > MAX_PASSWORD) {
      return res.status(400).json({ success: false, message: `New password must be at most ${MAX_PASSWORD} characters long` });
    }
    if (newPassword === currentPassword) {
      return res.status(400).json({ success: false, message: "New password must be different from the current password" });
    }

    const admin = await Admin.findById(req.user.id);
    if (!admin) return res.status(404).json({ success: false, message: "Admin account not found" });

    const ok = Admin.isHashed(admin.password)
      ? await bcrypt.compare(currentPassword, admin.password)
      : admin.password === currentPassword; // legacy plaintext
    if (!ok) return res.status(400).json({ success: false, message: "Current password is incorrect" }); // 400 (not 401) so the client does not treat it as an expired session

    admin.password = newPassword; // pre-save hook hashes it
    await admin.save();
    res.json({ success: true, message: "Password updated successfully" });
  } catch (err) {
    console.error("Admin change-password error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ✅ Create admin
router.post("/create", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
      return res.status(400).json({ success: false, message: "Email and password required" });
    }
    if (!EMAIL_RE.test(email.trim())) return res.status(400).json({ success: false, message: "A valid email is required" });
    if (password.length < MIN_PASSWORD) return res.status(400).json({ success: false, message: "Password must be at least 8 characters long" });
    if (password.length > MAX_PASSWORD) return res.status(400).json({ success: false, message: `Password must be at most ${MAX_PASSWORD} characters long` });

    const exists = await Admin.findOne({ email: email.trim() }).collation(ci);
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
    const target = await Admin.findOne({ email: email.trim() }).collation(ci);
    if (!target) return res.status(404).json({ success: false, message: "Admin not found" });
    if (String(target._id) === String(req.user.id)) {
      return res.status(400).json({ success: false, message: "You cannot remove your own account" });
    }
    if ((await Admin.countDocuments()) <= 1) {
      return res.status(400).json({ success: false, message: "Cannot remove the last remaining admin" });
    }
    await Admin.deleteOne({ _id: target._id });

    res.json({ success: true, message: "Admin removed successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

module.exports = router;
