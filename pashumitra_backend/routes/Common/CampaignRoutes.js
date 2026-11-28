import express from "express";
import auth from "../../middleware/auth.js";
const { requireRole } = auth;
import { 
  createCampaign, 
  getActiveCampaigns, 
  getDoctorHistory, 
  updateCampaign, 
  deleteCampaign, 
  getCampaignRegistrations   // ✅ added here
} from "../../controllers/campaignController.js";

const router = express.Router();

router.post("/create", requireRole("Doctor", "Admin"), createCampaign);
router.get("/active", getActiveCampaigns);
router.get("/history/:doctorId", getDoctorHistory);
router.put("/:id", requireRole("Doctor", "Admin"), updateCampaign);
router.delete("/:id", requireRole("Doctor", "Admin"), deleteCampaign);

// ✅ Add this new route
router.get("/:campaignId/registrations", getCampaignRegistrations);

export default router;
