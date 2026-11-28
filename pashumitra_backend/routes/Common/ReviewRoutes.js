import express from "express";
import mongoose from "mongoose";
import auth from "../../middleware/auth.js";
const { requireRole } = auth;
import Review from "../../models/Common/Review.js";
import Doctor from "../../models/Doctor/DoctorModel.js";
import Store from "../../models/MedicalStore/StoreModel.js";
import Farmer from "../../models/Farmer/FarmerModel.js";
import ConsultationRequest from "../../models/Common/consultationRequestModel.js";
import RegularMedicineOrder from "../../models/MedicalStore/MedicineOrder.js";
import CommunityMedicineOrder from "../../models/MedicalStore/CommunityMedicineOrder.js";
import H from "../../services/contentHelpers.js";

const router = express.Router();
const EDIT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const REF_MODELS = ["ConsultationRequest", "MedicineOrder", "CommunityMedicineOrder"];

// Recompute denormalized rating on the Doctor / Store profile of a target user
export async function recomputeRating(targetId, targetRole) {
  try {
    const [agg] = await Review.aggregate([
      { $match: { target: new mongoose.Types.ObjectId(String(targetId)) } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    const update = { ratingAvg: agg ? Math.round(agg.avg * 100) / 100 : 0, ratingCount: agg ? agg.count : 0 };
    const Model = targetRole === "Doctor" ? Doctor : Store;
    await Model.updateOne({ userId: targetId }, { $set: update });
  } catch (e) {
    console.error("recomputeRating failed:", e.message);
  }
}

async function summarize(targetId) {
  const rows = await Review.aggregate([
    { $match: { target: new mongoose.Types.ObjectId(String(targetId)) } },
    { $group: { _id: "$rating", n: { $sum: 1 } } },
  ]);
  const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let count = 0, total = 0;
  rows.forEach((r) => {
    if (breakdown[r._id] !== undefined) {
      breakdown[r._id] = r.n;
      count += r.n;
      total += r.n * r._id;
    }
  });
  return { avg: count ? Math.round((total / count) * 100) / 100 : 0, count, breakdown };
}

async function targetPayload(req, res, targetId) {
  const { page, limit, skip } = H.parsePaging(req, { force: true, defLimit: 20 });
  const [summary, rows] = await Promise.all([
    summarize(targetId),
    Review.find({ target: targetId }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
  ]);
  const names = await H.resolveNames(rows.map((r) => r.reviewer));
  H.setTotal(res, summary.count);
  return {
    summary,
    page,
    reviews: rows.map((r) => ({
      _id: r._id,
      rating: r.rating,
      comment: r.comment || "",
      createdAt: r.createdAt,
      reviewerName: names.get(String(r.reviewer)) || "User",
    })),
  };
}

function validRating(v) {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
}

// Pending order/consultation lookups
async function loadRef(refModel, refId, userId) {
  if (refModel === "ConsultationRequest") {
    const profile = await Farmer.findOne({ userId }).select("_id").lean();
    const c = await ConsultationRequest.findById(refId).select("doctorId farmerId status").lean();
    if (!c || !profile || String(c.farmerId) !== String(profile._id)) return { error: "Consultation not found", status: 404 };
    if (c.status !== "completed") return { error: "You can review only completed consultations", status: 400 };
    // ConsultationRequest.doctorId stores the doctor's USER _id (the schema ref says Doctor_User, but every
    // route compares it with req.user.id). Fall back to a profile lookup only for legacy rows.
    let doctorUserId = null;
    const asProfile = await Doctor.findOne({ userId: c.doctorId }).select("userId").lean();
    if (asProfile) doctorUserId = asProfile.userId;
    else {
      const legacy = await Doctor.findById(c.doctorId).select("userId").lean();
      if (legacy && legacy.userId) doctorUserId = legacy.userId;
    }
    if (!doctorUserId) return { error: "Doctor not found", status: 404 };
    return { target: doctorUserId, targetRole: "Doctor" };
  }
  const Model = refModel === "MedicineOrder" ? RegularMedicineOrder : CommunityMedicineOrder;
  const o = await Model.findById(refId).select("storeId farmerId status").lean();
  if (!o || String(o.farmerId) !== String(userId)) return { error: "Order not found", status: 404 };
  if (o.status !== "completed") return { error: "You can review only completed orders", status: 400 };
  return { target: o.storeId, targetRole: "MedicalStore" };
}

// Create a review (Farmer)
router.post("/", requireRole("Farmer"), async (req, res) => {
  try {
    const { refModel, refId, comment } = req.body || {};
    if (!REF_MODELS.includes(refModel)) return res.status(400).json({ message: `refModel must be one of ${REF_MODELS.join(", ")}` });
    if (!H.isId(refId)) return res.status(400).json({ message: "Valid refId is required" });
    const rating = validRating(req.body.rating);
    if (!rating) return res.status(400).json({ message: "rating must be a whole number from 1 to 5" });
    if (comment !== undefined && comment !== null && (typeof comment !== "string" || comment.length > 500)) {
      return res.status(400).json({ message: "comment must be text of 500 characters or fewer" });
    }

    const ref = await loadRef(refModel, refId, req.user.id);
    if (ref.error) return res.status(ref.status).json({ message: ref.error });

    let review;
    try {
      review = await Review.create({
        reviewer: req.user.id,
        target: ref.target,
        targetRole: ref.targetRole,
        ref: refId,
        refModel,
        rating,
        comment: typeof comment === "string" ? comment.trim() : undefined,
      });
    } catch (e) {
      if (e && e.code === 11000) return res.status(409).json({ message: "You have already reviewed this" });
      throw e;
    }
    await recomputeRating(ref.target, ref.targetRole);

    H.resolveName(req.user.id, "Farmer")
      .then((name) =>
        H.notify({
          userIds: [ref.target],
          type: "review",
          title: "New review received",
          message: `${name} rated you ${rating}/5${review.comment ? ": " + review.comment.slice(0, 80) : ""}`,
          data: { reviewId: String(review._id), rating },
        })
      )
      .catch(() => {});

    res.status(201).json(review);
  } catch (err) {
    console.error("Create review error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Reviews about me (doctor / store). Declared before /:id routes.
router.get("/received", requireRole("Doctor", "MedicalStore"), async (req, res) => {
  try {
    res.json(await targetPayload(req, res, req.user.id));
  } catch (err) {
    console.error("Received reviews error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Reviews I wrote (farmer): array of {refModel, ref, rating, ...}
router.get("/mine", requireRole("Farmer"), async (req, res) => {
  try {
    const rows = await Review.find({ reviewer: req.user.id }).sort({ createdAt: -1 }).limit(500).lean();
    res.json(
      rows.map((r) => ({
        _id: r._id, refModel: r.refModel, ref: r.ref, rating: r.rating, comment: r.comment || "",
        target: r.target, targetRole: r.targetRole, createdAt: r.createdAt,
      }))
    );
  } catch (err) {
    console.error("My reviews error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Completed consultations/orders I have not reviewed yet (farmer)
router.get("/pending", requireRole("Farmer"), async (req, res) => {
  try {
    const profile = await Farmer.findOne({ userId: req.user.id }).select("_id").lean();
    const reviewed = await Review.find({ reviewer: req.user.id }).select("refModel ref").lean();
    const done = new Set(reviewed.map((r) => `${r.refModel}:${r.ref}`));

    const [consults, regular, community] = await Promise.all([
      profile
        ? ConsultationRequest.find({ farmerId: profile._id, status: "completed" })
            .sort({ date: -1 }).limit(50).select("doctorId date").lean()
        : [],
      RegularMedicineOrder.find({ farmerId: req.user.id, status: "completed" })
        .sort({ createdAt: -1 }).limit(50).select("storeId createdAt").lean(),
      CommunityMedicineOrder.find({ farmerId: req.user.id, status: "completed" })
        .sort({ createdAt: -1 }).limit(50).select("storeId medicineName createdAt").lean(),
    ]);
    const storeIds = [...regular, ...community].map((o) => o.storeId);
    const storeProfiles = storeIds.length ? await Store.find({ userId: { $in: storeIds } }).select("userId storeName").lean() : [];
    const sn = new Map(storeProfiles.map((s) => [String(s.userId), s.storeName]));

    const pending = [];
    // doctorId holds the doctor's User _id: resolve display names from the Doctor profiles in one query
    const doctorProfiles = consults.length
      ? await Doctor.find({ userId: { $in: [...new Set(consults.map((c) => String(c.doctorId)))] } }).select("userId fullName").lean()
      : [];
    const doctorNameByUser = new Map(doctorProfiles.map((d) => [String(d.userId), d.fullName]));
    consults.forEach((c) => {
      if (!done.has(`ConsultationRequest:${c._id}`)) {
        pending.push({
          refModel: "ConsultationRequest", ref: c._id, targetRole: "Doctor",
          targetName: doctorNameByUser.get(String(c.doctorId)) || "Doctor", date: c.date,
        });
      }
    });
    regular.forEach((o) => {
      if (!done.has(`MedicineOrder:${o._id}`)) {
        pending.push({
          refModel: "MedicineOrder", ref: o._id, targetRole: "MedicalStore",
          targetName: sn.get(String(o.storeId)) || "Store", date: o.createdAt,
        });
      }
    });
    community.forEach((o) => {
      if (!done.has(`CommunityMedicineOrder:${o._id}`)) {
        pending.push({
          refModel: "CommunityMedicineOrder", ref: o._id, targetRole: "MedicalStore",
          targetName: sn.get(String(o.storeId)) || "Store", medicineName: o.medicineName, date: o.createdAt,
        });
      }
    });
    pending.sort((a, b) => new Date(b.date) - new Date(a.date));
    res.json(pending);
  } catch (err) {
    console.error("Pending reviews error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Public-to-logged-in: reviews of a doctor / store user
router.get("/target/:userId", async (req, res) => {
  try {
    if (!H.isId(req.params.userId)) return res.status(400).json({ message: "Invalid user id" });
    res.json(await targetPayload(req, res, req.params.userId));
  } catch (err) {
    console.error("Target reviews error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Edit own review within 7 days
router.put("/:id", requireRole("Farmer"), async (req, res) => {
  try {
    if (!H.isId(req.params.id)) return res.status(400).json({ message: "Invalid id" });
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: "Review not found" });
    if (String(review.reviewer) !== req.user.id) return res.status(403).json({ message: "You can only edit your own review" });
    if (Date.now() - new Date(review.createdAt).getTime() > EDIT_WINDOW_MS) {
      return res.status(403).json({ message: "Reviews can be edited only within 7 days" });
    }
    if (req.body.rating !== undefined) {
      const r = validRating(req.body.rating);
      if (!r) return res.status(400).json({ message: "rating must be a whole number from 1 to 5" });
      review.rating = r;
    }
    if (req.body.comment !== undefined) {
      if (typeof req.body.comment !== "string" || req.body.comment.length > 500) {
        return res.status(400).json({ message: "comment must be text of 500 characters or fewer" });
      }
      review.comment = req.body.comment.trim();
    }
    await review.save();
    await recomputeRating(review.target, review.targetRole);
    res.json(review);
  } catch (err) {
    console.error("Update review error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Delete own review (or Admin)
router.delete("/:id", async (req, res) => {
  try {
    if (!H.isId(req.params.id)) return res.status(400).json({ message: "Invalid id" });
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: "Review not found" });
    if (req.user.role !== "Admin" && String(review.reviewer) !== req.user.id) {
      return res.status(403).json({ message: "You can only delete your own review" });
    }
    await Review.deleteOne({ _id: review._id });
    await recomputeRating(review.target, review.targetRole);
    res.json({ message: "Review deleted" });
  } catch (err) {
    console.error("Delete review error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
