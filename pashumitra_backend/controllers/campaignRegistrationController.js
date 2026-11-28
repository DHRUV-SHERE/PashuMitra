import mongoose from "mongoose";
import CampaignRegistration from "../models/Farmer/FarmerCampaginRegisteration.js";
import Campaign from "../models/Common/campaignModel.js";
import DoctorHistory from "../models/Doctor/DoctorCampaignHistory.js";
import Farmer from "../models/Farmer/FarmerModel.js";
import User from "../models/UserModel.js";
import H from "../services/contentHelpers.js";

const ATTENDANCE = ["registered", "attended", "missed"];

// Seats a registration occupies (membersAttending, min 1)
const seatsOf = (reg) => (reg.membersAttending && reg.membersAttending > 0 ? reg.membersAttending : 1);

// Attach farmer display info (profile name + user email/phone) to lean registrations.
// `reg.farmer` stores the farmer's User _id (older rows might hold the Farmer profile _id: handled too).
export async function enrichRegistrations(regs) {
  const ids = [...new Set(regs.map((r) => String(r.farmer)))].filter(H.isId);
  const [profiles, users] = await Promise.all([
    ids.length ? Farmer.find({ $or: [{ userId: { $in: ids } }, { _id: { $in: ids } }] }).lean() : [],
    ids.length ? User.find({ _id: { $in: ids } }).select("email phone").lean() : [],
  ]);
  const byUser = new Map(profiles.map((p) => [String(p.userId), p]));
  const byProfile = new Map(profiles.map((p) => [String(p._id), p]));
  const userMap = new Map(users.map((u) => [String(u._id), u]));
  return regs.map((r) => {
    const key = String(r.farmer);
    const p = byUser.get(key) || byProfile.get(key);
    const u = userMap.get(key);
    const name = (p && p.fullName) || (u && u.email ? u.email.split("@")[0] : "Farmer");
    return {
      ...r,
      farmerName: name,
      farmer: {
        _id: r.farmer,
        name,
        fullName: name,
        email: u ? u.email : undefined,
        phone: u ? u.phone : undefined,
        village: p ? p.village : undefined,
        city: p ? p.city : undefined,
      },
    };
  });
}

// Farmer ids (User _id + Farmer profile _id) that belong to the authenticated user
async function myFarmerKeys(userId) {
  const profile = await Farmer.findOne({ userId }).select("_id").lean();
  return { profile, keys: profile ? [userId, String(profile._id)] : [userId] };
}

async function campaignOwnedBy(campaignId, req) {
  const campaign = await Campaign.findById(campaignId).select("organizerDoctor title");
  if (!campaign) return { status: 404, message: "Campaign not found" };
  if (req.user.role !== "Admin" && String(campaign.organizerDoctor) !== req.user.id) {
    return { status: 403, message: "Only the organizing doctor can access these registrations" };
  }
  return { campaign };
}

// Register farmer to campaign (farmer identity comes from the token; body ids are ignored)
export const registerFarmerToCampaign = async (req, res) => {
  try {
    const { campaignId, animalType, animalsCount, membersAttending, timeSlot, remarks } = req.body;
    if (!H.isId(campaignId)) return res.status(400).json({ message: "Valid campaignId is required" });

    // Farmers register as themselves. Admin may register on behalf of a farmer User id.
    let farmerUserId = req.user.id;
    if (req.user.role === "Admin") {
      if (!H.isId(req.body.farmerId)) return res.status(400).json({ message: "farmerId is required" });
      farmerUserId = String(req.body.farmerId);
    } else {
      const profile = await Farmer.findOne({ userId: req.user.id }).select("_id").lean();
      if (!profile) return res.status(403).json({ message: "Farmer profile not found" });
    }

    let animals = 0;
    if (animalsCount !== undefined && animalsCount !== null && animalsCount !== "") {
      animals = Number(animalsCount);
      if (!Number.isInteger(animals) || animals < 0 || animals > 10000) {
        return res.status(400).json({ message: "animalsCount must be a whole number between 0 and 10000" });
      }
    }
    let seats = 1;
    if (membersAttending !== undefined && membersAttending !== null && membersAttending !== "") {
      seats = Number(membersAttending);
      if (!Number.isInteger(seats) || seats < 1 || seats > 100) {
        return res.status(400).json({ message: "membersAttending must be a whole number between 1 and 100" });
      }
    }
    const type = H.trimStr(animalType, 100);
    const slot = H.trimStr(timeSlot, 50);
    const rem = H.trimStr(remarks, 500);

    const campaign = await Campaign.findById(campaignId);
    if (!campaign || campaign.isHidden) return res.status(404).json({ message: "Campaign not found" });
    if (!campaign.isActive || (campaign.endDate && new Date(campaign.endDate) < new Date())) {
      return res.status(400).json({ message: "Registration closed. Campaign has ended." });
    }

    const existing = await CampaignRegistration.findOne({ campaign: campaignId, farmer: farmerUserId }).select("_id");
    if (existing) return res.status(400).json({ message: "Already registered for this campaign" });

    // Atomically reserve seats (only succeeds while capacity remains)
    const reserved = await Campaign.findOneAndUpdate(
      {
        _id: campaignId,
        $expr: {
          $or: [
            { $not: [{ $gt: ["$maxParticipants", 0] }] },
            { $lte: [{ $add: [{ $ifNull: ["$participants", 0] }, seats] }, "$maxParticipants"] },
          ],
        },
      },
      { $inc: { participants: seats } },
      { new: true }
    );
    if (!reserved) return res.status(400).json({ message: "Registration closed. Campaign is full." });

    let registration;
    try {
      registration = await CampaignRegistration.create({
        campaign: campaignId,
        farmer: farmerUserId,
        animalType: type,
        animalsCount: animals,
        membersAttending: seats,
        timeSlot: slot,
        remarks: rem,
      });
    } catch (err) {
      await Campaign.updateOne({ _id: campaignId }, { $inc: { participants: -seats } }); // roll back the seats
      if (err && err.code === 11000) return res.status(400).json({ message: "Already registered for this campaign" });
      throw err;
    }

    // notify the organizing doctor
    H.resolveName(farmerUserId, "Farmer")
      .then((name) =>
        H.notify({
          userIds: [campaign.organizerDoctor],
          type: "campaign",
          title: "New campaign registration",
          message: `${name} registered for "${campaign.title}" (${seats} attending)`,
          data: { campaignId, registrationId: String(registration._id) },
        })
      )
      .catch(() => {});

    res.status(201).json({
      message: "Registered successfully",
      registration,
      participants: reserved.participants,
    });
  } catch (err) {
    console.error("Register campaign error:", err);
    res.status(400).json({ message: "Error registering for campaign" });
  }
};

// Registrations for a campaign (organizing doctor or Admin)
export const getCampaignRegistrations = async (req, res) => {
  try {
    const { campaignId } = req.params;
    if (!H.isId(campaignId)) return res.status(400).json({ message: "Invalid campaign id" });
    const own = await campaignOwnedBy(campaignId, req);
    if (own.message) return res.status(own.status).json({ message: own.message });
    const regs = await CampaignRegistration.find({ campaign: campaignId }).sort({ createdAt: -1 }).lean();
    res.json(await enrichRegistrations(regs));
  } catch (err) {
    console.error("Get registrations error:", err);
    res.status(500).json({ message: "Error fetching registrations" });
  }
};

// A farmer's registrations including campaign details (+ history snapshot if campaign was removed)
async function listFor(keys) {
  const regs = await CampaignRegistration.find({ farmer: { $in: keys } })
    .sort({ createdAt: -1 })
    .populate("campaign")
    .lean();
  const orphanIds = regs.filter((r) => !r.campaign).map((r) => r._id);
  if (orphanIds.length) {
    const raw = await CampaignRegistration.find({ _id: { $in: orphanIds } }).select("campaign").lean();
    const cids = raw.map((r) => r.campaign);
    const hist = await DoctorHistory.find({ "campaignData._id": { $in: cids.concat(cids.map(String)) } }).lean();
    const hmap = new Map(hist.map((h) => [String(h.campaignData._id), h.campaignData]));
    const rawMap = new Map(raw.map((r) => [String(r._id), String(r.campaign)]));
    regs.forEach((r) => {
      if (!r.campaign) {
        const snap = hmap.get(rawMap.get(String(r._id)));
        if (snap) r.campaign = { ...snap, status: "completed", removed: true };
      }
    });
  }
  const now = new Date();
  regs.forEach((r) => {
    if (r.campaign && r.campaign.startDate) r.campaign.status = H.computeStatus(r.campaign, now);
  });
  return regs;
}

// Farmer: my registrations
export const getMyRegistrations = async (req, res) => {
  try {
    const { keys } = await myFarmerKeys(req.user.id);
    res.json(await listFor(keys));
  } catch (err) {
    console.error("My registrations error:", err);
    res.status(500).json({ message: "Error fetching registrations" });
  }
};

// Farmer's registered campaigns by id (User id or Farmer profile id of the caller; Admin any)
export const getFarmerRegistrations = async (req, res) => {
  try {
    const { farmerId } = req.params;
    if (!H.isId(farmerId)) return res.status(400).json({ message: "Invalid farmer id" });
    if (req.user.role !== "Admin") {
      const { keys } = await myFarmerKeys(req.user.id);
      if (!keys.includes(String(farmerId))) {
        return res.status(403).json({ message: "You can only view your own registrations" });
      }
    }
    const keys = [String(farmerId)];
    const prof = await Farmer.findOne({ $or: [{ userId: farmerId }, { _id: farmerId }] }).select("_id userId").lean();
    if (prof) keys.push(String(prof._id), String(prof.userId));
    res.json(await listFor([...new Set(keys)]));
  } catch (err) {
    console.error("Farmer registrations error:", err);
    res.status(500).json({ message: "Error fetching farmer registrations" });
  }
};

// Cancel a registration (owning farmer or Admin); frees the seats atomically
export const cancelRegistration = async (req, res) => {
  try {
    const { regId } = req.params;
    if (!H.isId(regId)) return res.status(400).json({ message: "Invalid registration id" });
    const reg = await CampaignRegistration.findById(regId);
    if (!reg) return res.status(404).json({ message: "Registration not found" });
    if (req.user.role !== "Admin") {
      const { keys } = await myFarmerKeys(req.user.id);
      if (!keys.includes(String(reg.farmer))) {
        return res.status(403).json({ message: "You can only cancel your own registration" });
      }
    }
    const del = await CampaignRegistration.findOneAndDelete({ _id: regId });
    if (del) {
      const seats = seatsOf(del);
      await Campaign.updateOne({ _id: del.campaign, participants: { $gte: seats } }, { $inc: { participants: -seats } });
      const camp = await Campaign.findById(del.campaign).select("organizerDoctor title").lean();
      if (camp) {
        H.resolveName(del.farmer, "Farmer")
          .then((name) =>
            H.notify({
              userIds: [camp.organizerDoctor],
              type: "campaign",
              title: "Registration cancelled",
              message: `${name} cancelled registration for "${camp.title}"`,
              data: { campaignId: String(del.campaign) },
            })
          )
          .catch(() => {});
      }
    }
    res.json({ message: "Registration cancelled" });
  } catch (err) {
    console.error("Cancel registration error:", err);
    res.status(500).json({ message: "Error cancelling registration" });
  }
};

// Doctor marks attendance (organizing doctor of the campaign, or Admin)
export const updateAttendance = async (req, res) => {
  try {
    const { regId } = req.params;
    if (!H.isId(regId)) return res.status(400).json({ message: "Invalid registration id" });
    const { status } = req.body;
    if (!ATTENDANCE.includes(status)) {
      return res.status(400).json({ message: `status must be one of: ${ATTENDANCE.join(", ")}` });
    }
    const reg = await CampaignRegistration.findById(regId);
    if (!reg) return res.status(404).json({ message: "Registration not found" });
    const campaign = await Campaign.findById(reg.campaign).select("organizerDoctor title");
    const isOwner = campaign && String(campaign.organizerDoctor) === req.user.id;
    if (req.user.role !== "Admin" && !isOwner) {
      return res.status(403).json({ message: "Only the organizing doctor can update attendance" });
    }
    const changed = reg.attendanceStatus !== status;
    reg.attendanceStatus = status;
    await reg.save();

    if (changed && status !== "registered") {
      H.notify({
        userIds: [reg.farmer],
        type: "campaign",
        title: "Attendance updated",
        message: `You were marked ${status} for "${campaign ? campaign.title : "a campaign"}"`,
        data: { campaignId: String(reg.campaign), registrationId: String(reg._id), attendanceStatus: status },
      });
    }
    res.json(reg);
  } catch (err) {
    console.error("Attendance error:", err);
    res.status(400).json({ message: "Error updating attendance" });
  }
};
