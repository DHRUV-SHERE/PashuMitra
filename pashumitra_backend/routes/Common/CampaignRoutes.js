import express from "express";
import auth from "../../middleware/auth.js";
const { requireRole, requireSelfOrAdmin } = auth;
import {
  createCampaign,
  getActiveCampaigns,
  getMyCampaigns,
  getDoctorHistory,
  updateCampaign,
  deleteCampaign,
  getCampaignRegistrations,
} from "../../controllers/campaignController.js";

const router = express.Router();

router.post("/create", requireRole("Doctor", "Admin"), createCampaign);
router.get("/active", getActiveCampaigns);
router.get("/mine", requireRole("Doctor"), getMyCampaigns);
router.get("/history/:doctorId", requireRole("Doctor", "Admin"), requireSelfOrAdmin("doctorId"), getDoctorHistory);
router.put("/:id", requireRole("Doctor", "Admin"), updateCampaign);
router.delete("/:id", requireRole("Doctor", "Admin"), deleteCampaign);

// Registrations of a campaign: organizing doctor or Admin (checked in controller)
router.get("/:campaignId/registrations", requireRole("Doctor", "Admin"), getCampaignRegistrations);

export default router;
