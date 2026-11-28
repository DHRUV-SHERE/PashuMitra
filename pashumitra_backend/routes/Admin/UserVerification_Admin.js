const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const UserVerification = require("../../models/Common/userVerificationModel");
const User = require("../../models/UserModel");
const { notifyUsers } = require("../../services/notify.js");
const { sendEmail, escapeHtml } = require("../../services/emailService");

// ✅ Get all verification requests
router.get("/", async (req, res) => {
  try {
    const verifications = await UserVerification.aggregate([
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $lookup: {
          from: "farmer_users",
          localField: "user._id",
          foreignField: "userId",
          as: "farmer",
        },
      },
      {
        $lookup: {
          from: "doctor_users",
          localField: "user._id",
          foreignField: "userId",
          as: "doctor",
        },
      },
      {
        $lookup: {
          from: "store_users",
          localField: "user._id",
          foreignField: "userId",
          as: "store",
        },
      },
      {
        $addFields: {
          fullName: {
            $ifNull: [
              { $arrayElemAt: ["$farmer.fullName", 0] },
              { $arrayElemAt: ["$doctor.fullName", 0] },
            ],
          },
          storeName: { $arrayElemAt: ["$store.storeName", 0] },
        },
      },
      {
        $project: {
          verificationDocument: 1,
          verificationStatus: 1,
          licenseNumber: 1,
          rejectionReason: 1,
          reviewedAt: 1,
          reviewedBy: 1,
          createdAt: 1,
          updatedAt: 1,
          "user.email": 1,
          "user.phone": 1,
          "user.role": 1,
          fullName: 1,
          storeName: 1,
        },
      },
      { $sort: { createdAt: -1 } },
    ]);

    res.json(verifications);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch verifications" });
  }
});

// ✅ Get details of a single verification
router.get("/:id", async (req, res) => {
  try {
    const objectId = new mongoose.Types.ObjectId(req.params.id);

    const verification = await UserVerification.aggregate([
      { $match: { _id: objectId } },
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $lookup: {
          from: "farmer_users",
          localField: "user._id",
          foreignField: "userId",
          as: "farmer",
        },
      },
      {
        $lookup: {
          from: "doctor_users",
          localField: "user._id",
          foreignField: "userId",
          as: "doctor",
        },
      },
      {
        $lookup: {
          from: "store_users",
          localField: "user._id",
          foreignField: "userId",
          as: "store",
        },
      },
      {
        $addFields: {
          fullName: {
            $ifNull: [
              { $arrayElemAt: ["$farmer.fullName", 0] },
              { $arrayElemAt: ["$doctor.fullName", 0] },
            ],
          },
          storeName: { $arrayElemAt: ["$store.storeName", 0] },
        },
      },
      {
        $project: {
          verificationDocument: 1,
          verificationStatus: 1,
          licenseNumber: 1,
          rejectionReason: 1,
          reviewedAt: 1,
          reviewedBy: 1,
          createdAt: 1,
          updatedAt: 1,
          "user.email": 1,
          "user.phone": 1,
          "user.role": 1,
          fullName: 1,
          storeName: 1,
          farmer: 1,
          doctor: 1,
          store: 1,
        },
      },
    ]);

    if (!verification || verification.length === 0) {
      return res.status(404).json({ error: "Not found" });
    }

    res.json(verification[0]);
  } catch (err) {
    console.error("Error fetching verification details:", err);
    res.status(500).json({ error: "Failed to fetch verification details" });
  }
});

// Best-effort email + in-app notification for a verification decision (never blocks / throws)
const announceDecision = async (verification, approved, reason) => {
  try {
    const user = await User.findById(verification.userId).select("email");
    await notifyUsers({
      userIds: [verification.userId],
      type: "verification",
      title: approved ? "Verification approved" : "Verification rejected",
      message: approved
        ? "Your account has been verified. Thank you!"
        : `Your verification was rejected${reason ? `: ${reason}.` : "."} Please re-submit your document.`,
      data: { verificationId: String(verification._id), status: approved ? "approved" : "rejected", reason: reason || null },
    });
    if (user && user.email) {
      const subject = approved ? "Your PashuMitra account is verified" : "Your PashuMitra verification was rejected";
      const body = approved
        ? "<p>Good news - your documents were reviewed and your account is now <b>verified</b>.</p>"
        : `<p>Your verification request was not approved.</p>${reason ? `<p><b>Reason:</b> ${escapeHtml(reason)}</p>` : ""}<p>Please log in and re-submit a valid document.</p>`;
      sendEmail({ to: user.email, subject, html: body }).catch(() => {});
    }
  } catch (err) {
    console.error("Verification notification failed:", err.message);
  }
};

// ✅ Approve verification
router.put("/:id/approve", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid id" });
    const verification = await UserVerification.findByIdAndUpdate(
      req.params.id,
      {
        verificationStatus: "approved",
        isVerified: true,
        reviewedAt: new Date(),
        reviewedBy: req.user && mongoose.isValidObjectId(req.user.id) ? req.user.id : undefined,
        $unset: { rejectionReason: 1 },
      },
      { new: true }
    );
    if (!verification) return res.status(404).json({ error: "Verification not found" });
    announceDecision(verification, true);
    res.json({ success: true, verification });
  } catch (err) {
    res.status(500).json({ error: "Failed to approve" });
  }
});

// ✅ Reject verification (reason is stored and shown to the user)
router.put("/:id/reject", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid id" });
    const reason = typeof (req.body || {}).reason === "string" ? req.body.reason.trim().slice(0, 500) : "";
    const verification = await UserVerification.findByIdAndUpdate(
      req.params.id,
      {
        verificationStatus: "rejected",
        isVerified: false,
        rejectionReason: reason || undefined,
        reviewedAt: new Date(),
        reviewedBy: req.user && mongoose.isValidObjectId(req.user.id) ? req.user.id : undefined,
      },
      { new: true }
    );
    if (!verification) return res.status(404).json({ error: "Verification not found" });
    announceDecision(verification, false, reason);
    res.json({ success: true, verification, reason });
  } catch (err) {
    res.status(500).json({ error: "Failed to reject" });
  }
});

module.exports = router;
