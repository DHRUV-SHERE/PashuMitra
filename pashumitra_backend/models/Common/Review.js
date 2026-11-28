const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    target: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    targetRole: { type: String, enum: ["Doctor", "MedicalStore"], required: true },
    ref: { type: mongoose.Schema.Types.ObjectId, required: true },
    refModel: {
      type: String,
      enum: ["ConsultationRequest", "MedicineOrder", "CommunityMedicineOrder"],
      required: true,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, maxlength: 500, trim: true },
  },
  { timestamps: true }
);

reviewSchema.index({ reviewer: 1, refModel: 1, ref: 1 }, { unique: true });
reviewSchema.index({ target: 1, createdAt: -1 });

module.exports = mongoose.models.Review || mongoose.model("Review", reviewSchema);
