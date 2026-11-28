// routes/Common/userVerificationRoutes.js
const express = require("express");
const router = express.Router();
const User = require("../../models/UserModel");
const UserVerification = require("../../models/Common/userVerificationModel");
const multer = require("multer");
const streamifier = require("streamifier");
const cloudinary = require("cloudinary").v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const { verificationUpload } = require("../../middleware/upload");
const upload = verificationUpload;
const { requireSelfOrAdmin } = require("../../middleware/auth");

// ✅ Upload verification document
router.post("/upload/:userId", requireSelfOrAdmin("userId"), upload.single("document"), async (req, res) => {
  try {
    const { licenseNumber } = req.body;
    const user = await User.findById(req.params.userId);

    if (!user) return res.status(404).json({ message: "User not found" });

    // Role-based requirement
    if (["Doctor", "MedicalStore"].includes(user.role) && !licenseNumber) {
      return res.status(400).json({ message: "License number is required" });
    }

    if (!req.file) return res.status(400).json({ message: "Document file is required" });

    // Upload to Cloudinary
    const streamUpload = (buffer) => {
      return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: `${user.role.toLowerCase()}_verification` },
          (error, result) => {
            if (result) resolve(result);
            else reject(error);
          }
        );
        streamifier.createReadStream(buffer).pipe(stream);
      });
    };

    const result = await streamUpload(req.file.buffer);

    // Create/Update verification
    const verification = await UserVerification.findOneAndUpdate(
      { userId: user._id },
      {
        userId: user._id,
        licenseNumber: licenseNumber || null,
        verificationDocument: {
          url: result.secure_url,
          public_id: result.public_id,
        },
        verificationStatus: "pending",
        isVerified: false,
        // a re-submission clears the previous decision
        rejectionReason: null,
        reviewedAt: null,
        reviewedBy: null,
      },
      { upsert: true, new: true }
    );

    res.json({ message: "Uploaded successfully", verification });
  } catch (error) {
    console.error("Upload failed:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ Get status for user
router.get("/status/:userId", requireSelfOrAdmin("userId"), async (req, res) => {
  try {
    const verification = await UserVerification.findOne({ userId: req.params.userId });
    if (!verification) {
      return res.json({ verificationStatus: "not_submitted", isVerified: false, rejectionReason: null });
    }
    // includes rejectionReason / reviewedAt when an admin has decided
    res.json(verification);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
