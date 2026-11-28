import express from "express";
import auth from "../../middleware/auth.js";
const { requireRole } = auth;
import {
  registerFarmerToCampaign,
  getCampaignRegistrations,
  getFarmerRegistrations,
  getMyRegistrations,
  cancelRegistration,
  updateAttendance,
} from "../../controllers/campaignRegistrationController.js";

const router = express.Router();

// Farmer registers (identity taken from the token)
router.post("/register", requireRole("Farmer", "Admin"), registerFarmerToCampaign);

// Organizing doctor (or Admin) fetches registrations for a campaign
router.get("/campaign/:campaignId", requireRole("Doctor", "Admin"), getCampaignRegistrations);

// Farmer: my registrations (must precede /farmer/:farmerId)
router.get("/farmer/me", requireRole("Farmer"), getMyRegistrations);

// Farmer sees their registered campaigns (ownership checked in controller)
router.get("/farmer/:farmerId", requireRole("Farmer", "Admin"), getFarmerRegistrations);

// Organizing doctor (or Admin) updates attendance
router.put("/:regId/attendance", requireRole("Doctor", "Admin"), updateAttendance);

// Owning farmer (or Admin) cancels a registration
router.delete("/:regId", requireRole("Farmer", "Admin"), cancelRegistration);

export default router;
