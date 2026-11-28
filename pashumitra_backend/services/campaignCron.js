import cron from "node-cron";
import mongoose from "mongoose";
import { autoDeleteExpiredCampaigns } from "../controllers/campaignController.js";

// Runs every day at 00:00 (server time). Skips if the DB is not connected yet and never throws.
cron.schedule("0 0 * * *", async () => {
  try {
    if (mongoose.connection.readyState !== 1) {
      console.warn("Campaign cleanup skipped: database not connected");
      return;
    }
    console.log("Running Campaign Cleanup Job...");
    await autoDeleteExpiredCampaigns();
  } catch (err) {
    console.error("Campaign cleanup job failed:", err.message);
  }
});
