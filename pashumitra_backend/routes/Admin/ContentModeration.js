import express from "express";
import auth from "../../middleware/auth.js";
const { protect, requireRole } = auth;
import Post from "../../models/Common/postModel.js";
import DocBlog from "../../models/Common/blogModel.js";
import Campaign from "../../models/Common/campaignModel.js";
import CampaignRegistration from "../../models/Farmer/FarmerCampaginRegisteration.js";
import Review from "../../models/Common/Review.js";
import H from "../../services/contentHelpers.js";
import { recomputeRating } from "../Common/ReviewRoutes.js";

const router = express.Router();
// Admin only (also guarded by the /api/admin mount in server.js)
router.use(protect, requireRole("Admin"));

const TYPES = {
  posts: { Model: Post, authorField: "author", notifyType: "post", label: "post" },
  docs: { Model: DocBlog, authorField: "author", notifyType: "post", label: "document" },
  campaigns: { Model: Campaign, authorField: "organizerDoctor", notifyType: "campaign", label: "campaign" },
};

const typeOf = (req, res, next) => {
  const t = TYPES[req.params.type];
  if (!t) return res.status(404).json({ message: "Unknown content type (use posts, docs or campaigns)" });
  req.ctype = t;
  next();
};

const filterOf = (req) => {
  const f = {};
  if (req.query.hidden === "true") f.isHidden = true;
  else if (req.query.hidden === "false") f.isHidden = { $ne: true };
  return f;
};

// Reviews moderation (declared before the /:type routes)
router.get("/reviews", async (req, res) => {
  try {
    const { skip, limit } = H.parsePaging(req, { force: true, defLimit: 20 });
    const [total, rows] = await Promise.all([
      Review.countDocuments(),
      Review.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ]);
    const names = await H.resolveNames(rows.flatMap((r) => [r.reviewer, r.target]));
    H.setTotal(res, total);
    res.json(
      rows.map((r) => ({
        ...r,
        reviewerName: names.get(String(r.reviewer)) || "User",
        targetName: names.get(String(r.target)) || "User",
      }))
    );
  } catch (err) {
    console.error("Moderation reviews error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

router.delete("/reviews/:id", async (req, res) => {
  try {
    if (!H.isId(req.params.id)) return res.status(400).json({ message: "Invalid id" });
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) return res.status(404).json({ message: "Review not found" });
    await recomputeRating(review.target, review.targetRole);
    res.json({ message: "Review deleted" });
  } catch (err) {
    console.error("Moderation delete review error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// List items with author + engagement + isHidden
router.get("/:type", typeOf, async (req, res) => {
  try {
    const { Model, authorField } = req.ctype;
    const { skip, limit } = H.parsePaging(req, { force: true, defLimit: 20 });
    const filter = filterOf(req);
    const [total, items] = await Promise.all([
      Model.countDocuments(filter),
      Model.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ]);
    H.setTotal(res, total);
    const names = await H.resolveNames(items.map((i) => i[authorField]));

    let regMap = new Map();
    if (req.params.type === "campaigns" && items.length) {
      const stats = await CampaignRegistration.aggregate([
        { $match: { campaign: { $in: items.map((i) => i._id) } } },
        { $group: { _id: "$campaign", n: { $sum: 1 } } },
      ]);
      regMap = new Map(stats.map((s) => [String(s._id), s.n]));
    }

    res.json(
      items.map((i) => {
        const base = {
          _id: i._id,
          title: i.title,
          author: i[authorField],
          authorName: names.get(String(i[authorField])) || i.authorName || "User",
          isHidden: !!i.isHidden,
          hiddenReason: i.hiddenReason || "",
          createdAt: i.createdAt,
        };
        if (req.params.type === "posts") {
          return { ...base, likesCount: (i.likes || []).length, commentsCount: (i.comments || []).length };
        }
        if (req.params.type === "docs") return { ...base, views: i.views || 0, downloads: i.downloads || 0 };
        return {
          ...base,
          participants: i.participants || 0,
          maxParticipants: i.maxParticipants,
          registrationsCount: regMap.get(String(i._id)) || 0,
          startDate: i.startDate,
          endDate: i.endDate,
          status: H.computeStatus(i),
        };
      })
    );
  } catch (err) {
    console.error("Moderation list error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

async function setHidden(req, res, hidden) {
  try {
    const { id } = req.params;
    if (!H.isId(id)) return res.status(400).json({ message: "Invalid id" });
    const { Model, authorField, notifyType, label } = req.ctype;
    const reason = hidden ? H.trimStr(req.body && req.body.reason, 500) || "" : "";
    if (hidden && !reason) return res.status(400).json({ message: "A reason is required to hide content" });
    const item = await Model.findByIdAndUpdate(id, { $set: { isHidden: hidden, hiddenReason: reason } }, { new: true });
    if (!item) return res.status(404).json({ message: "Item not found" });
    H.notify({
      userIds: [item[authorField]],
      type: notifyType,
      title: hidden ? `Your ${label} was hidden` : `Your ${label} is visible again`,
      message: hidden
        ? `"${item.title}" was hidden by an administrator. Reason: ${reason}`
        : `"${item.title}" has been restored by an administrator.`,
      data: { id, moderation: hidden ? "hidden" : "unhidden" },
    });
    res.json({ message: hidden ? "Hidden" : "Unhidden", item });
  } catch (err) {
    console.error("Moderation hide error:", err);
    res.status(500).json({ message: "Server error" });
  }
}
router.patch("/:type/:id/hide", typeOf, (req, res) => setHidden(req, res, true));
router.patch("/:type/:id/unhide", typeOf, (req, res) => setHidden(req, res, false));

router.delete("/:type/:id", typeOf, async (req, res) => {
  try {
    const { id } = req.params;
    if (!H.isId(id)) return res.status(400).json({ message: "Invalid id" });
    const { Model, authorField, notifyType, label } = req.ctype;
    const item = await Model.findByIdAndDelete(id);
    if (!item) return res.status(404).json({ message: "Item not found" });

    // Cloudinary cleanup (best effort)
    if (req.params.type === "posts") {
      Promise.all((item.images || []).map((x) => H.destroyAsset(x.public_id, x.resource_type))).catch(() => {});
    } else if (req.params.type === "docs" && item.file && item.file.public_id) {
      H.destroyAsset(item.file.public_id, item.file.resource_type).catch(() => {});
    }
    H.notify({
      userIds: [item[authorField]],
      type: notifyType,
      title: `Your ${label} was removed`,
      message: `"${item.title}" was removed by an administrator.`,
      data: { id, moderation: "deleted" },
    });
    res.json({ message: "Deleted" });
  } catch (err) {
    console.error("Moderation delete error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
