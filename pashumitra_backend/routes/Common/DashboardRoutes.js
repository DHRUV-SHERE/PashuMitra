import express from "express";
import mongoose from "mongoose";
import auth from "../../middleware/auth.js";
const { requireRole, requireSelfOrAdmin } = auth;
import {
  getCampaignCountByDoctor,
  getRecentCampaignsByDoctor,
} from "../../controllers/campaignController.js";

import {
  getPostCountByDoctor,
  getRecentPostsByDoctor,
} from "../../controllers/postController.js";

import {
  getDocCountByDoctor,
  getRecentDocsByDoctor,
} from "../../controllers/blogController.js";

import Post from "../../models/Common/postModel.js";
import DocBlog from "../../models/Common/blogModel.js";
import Campaign from "../../models/Common/campaignModel.js";
import CampaignRegistration from "../../models/Farmer/FarmerCampaginRegisteration.js";

const router = express.Router();

// Campaigns
router.get("/campaigns/count/:doctorId", getCampaignCountByDoctor);
router.get("/campaigns/recent/:doctorId", getRecentCampaignsByDoctor);

// Posts
router.get("/posts/count/:doctorId", getPostCountByDoctor);
router.get("/posts/recent/:doctorId", getRecentPostsByDoctor);

// Docs
router.get("/docs/count/:doctorId", getDocCountByDoctor);
router.get("/docs/recent/:doctorId", getRecentDocsByDoctor);

// Doctor engagement totals + top items (owner or Admin only). :doctorId = the doctor's User id.
router.get(
  "/doctor/:doctorId/engagement",
  requireRole("Doctor", "Admin"),
  requireSelfOrAdmin("doctorId"),
  async (req, res) => {
    try {
      const { doctorId } = req.params;
      if (!mongoose.isValidObjectId(doctorId)) return res.status(400).json({ message: "Invalid doctor id" });
      const author = new mongoose.Types.ObjectId(doctorId);

      const [posts, docs, campaigns] = await Promise.all([
        Post.aggregate([
          { $match: { author } },
          {
            $project: {
              title: 1, createdAt: 1,
              likesCount: { $size: { $ifNull: ["$likes", []] } },
              commentsCount: { $size: { $ifNull: ["$comments", []] } },
            },
          },
          { $addFields: { score: { $add: ["$likesCount", "$commentsCount"] } } },
        ]),
        DocBlog.find({ author }).select("title views downloads createdAt").lean(),
        Campaign.find({ organizerDoctor: author }).select("title participants maxParticipants createdAt").lean(),
      ]);

      const regStats = campaigns.length
        ? await CampaignRegistration.aggregate([
            { $match: { campaign: { $in: campaigns.map((c) => c._id) } } },
            { $group: { _id: "$campaign", registrations: { $sum: 1 } } },
          ])
        : [];
      const rm = new Map(regStats.map((r) => [String(r._id), r.registrations]));
      const campaignRows = campaigns.map((c) => ({
        _id: c._id, title: c.title, participants: c.participants || 0,
        registrations: rm.get(String(c._id)) || 0,
      }));

      const sum = (arr, k) => arr.reduce((s, x) => s + (x[k] || 0), 0);
      const top = (arr, k) => [...arr].sort((a, b) => (b[k] || 0) - (a[k] || 0)).slice(0, 5);
      const docRows = docs.map((d) => ({ ...d, views: d.views || 0, downloads: d.downloads || 0, score: (d.views || 0) + (d.downloads || 0) }));

      res.json({
        totals: {
          posts: posts.length,
          docs: docs.length,
          campaigns: campaigns.length,
          likes: sum(posts, "likesCount"),
          comments: sum(posts, "commentsCount"),
          views: sum(docRows, "views"),
          downloads: sum(docRows, "downloads"),
          registrations: sum(campaignRows, "registrations"),
          participants: sum(campaignRows, "participants"),
        },
        top: {
          posts: top(posts, "score"),
          docs: top(docRows, "score"),
          campaigns: top(campaignRows, "registrations"),
        },
      });
    } catch (err) {
      console.error("Engagement error:", err);
      res.status(500).json({ message: "Error fetching engagement" });
    }
  }
);

export default router;
