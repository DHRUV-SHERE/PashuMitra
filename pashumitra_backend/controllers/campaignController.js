import Campaign from "../models/Common/campaignModel.js";
import DoctorHistory from "../models/Doctor/DoctorCampaignHistory.js";
import CampaignRegistration from "../models/Farmer/FarmerCampaginRegisteration.js";
import Doctor from "../models/Doctor/DoctorModel.js";
import User from "../models/UserModel.js";
import H from "../services/contentHelpers.js";
import { enrichRegistrations } from "./campaignRegistrationController.js";

const visible = { isHidden: { $ne: true } };
const isAdmin = (req) => req.user && req.user.role === "Admin";
const MAX_NOTIFY = 5000; // cap on recipients in a single broadcast notification

// ---- input validation: whitelist of editable fields (no mass assignment)
function pickCampaign(body, { partial }) {
  const out = {};
  const err = (message) => ({ error: message });
  const strField = (key, max) => {
    if (body[key] === undefined) return;
    if (typeof body[key] !== "string" && body[key] !== null) return err(`${key} must be text`);
    out[key] = (body[key] || "").trim().slice(0, max);
  };
  let e;
  if (body.title !== undefined || !partial) {
    const t = H.trimStr(body.title, 200);
    if (!t) return err("title is required");
    out.title = t;
  }
  for (const [k, m] of [
    ["description", 3000], ["location", 300], ["startTime", 20], ["endTime", 20],
    ["organizerOrg", 200], ["benefits", 1000], ["contact", 100], ["animalType", 200],
  ]) {
    e = strField(k, m);
    if (e) return e;
  }
  for (const k of ["startDate", "endDate"]) {
    if (body[k] !== undefined || !partial) {
      const d = new Date(body[k]);
      if (body[k] === undefined || body[k] === null || body[k] === "" || isNaN(d.getTime())) {
        return err(`${k} must be a valid date`);
      }
      out[k] = d;
    }
  }
  if (out.startDate && out.endDate && out.endDate < out.startDate) return err("endDate cannot be before startDate");
  if (body.campaignType !== undefined) {
    if (!["awareness", "with_animals"].includes(body.campaignType)) {
      return err("campaignType must be awareness or with_animals");
    }
    out.campaignType = body.campaignType;
  }
  if (body.maxParticipants !== undefined) {
    if (body.maxParticipants === null || body.maxParticipants === "") out.maxParticipants = undefined;
    else {
      const n = Number(body.maxParticipants);
      if (!Number.isInteger(n) || n < 1 || n > 1000000) return err("maxParticipants must be a whole number >= 1");
      out.maxParticipants = n;
    }
  }
  return { data: out };
}

// organizer display info, added without changing existing fields
async function withOrganizers(list) {
  const ids = list.map((c) => String(c.organizerDoctor && c.organizerDoctor._id ? c.organizerDoctor._id : c.organizerDoctor));
  const [docs, users] = await Promise.all([
    Doctor.find({ userId: { $in: ids.filter(H.isId) } }).select("userId fullName hospitalname").lean(),
    User.find({ _id: { $in: ids.filter(H.isId) } }).select("email phone").lean(),
  ]);
  const dm = new Map(docs.map((d) => [String(d.userId), d]));
  const um = new Map(users.map((u) => [String(u._id), u]));
  return list.map((c) => {
    const id = String(c.organizerDoctor && c.organizerDoctor._id ? c.organizerDoctor._id : c.organizerDoctor);
    const d = dm.get(id);
    const u = um.get(id);
    const name = (d && d.fullName) || (u && u.email ? u.email.split("@")[0] : "Doctor");
    return {
      ...c,
      organizerName: name,
      organizerDoctor: { _id: id, name, fullName: name, email: u ? u.email : undefined, phone: u ? u.phone : undefined },
    };
  });
}

function progressOf(c, now) {
  if (!c.startDate || !c.endDate) return 0;
  const total = new Date(c.endDate) - new Date(c.startDate);
  const passed = now - new Date(c.startDate);
  if (total <= 0) return now >= new Date(c.endDate) ? 100 : 0;
  return Math.min(100, Math.max(0, Math.round((passed / total) * 100)));
}

async function registeredFarmerIds(campaignId) {
  const regs = await CampaignRegistration.find({ campaign: campaignId }).select("farmer").lean();
  return [...new Set(regs.map((r) => String(r.farmer)))].slice(0, MAX_NOTIFY);
}

// Snapshot of registrations stored with the history record
async function snapshotRegistrations(campaign) {
  const regs = await CampaignRegistration.find({ campaign: campaign._id }).sort({ createdAt: 1 }).limit(500).lean();
  const rows = await enrichRegistrations(regs);
  return {
    total: regs.length,
    attended: regs.filter((r) => r.attendanceStatus === "attended").length,
    missed: regs.filter((r) => r.attendanceStatus === "missed").length,
    participants: campaign.participants || 0,
    registrations: rows.map((r) => ({
      farmerId: r.farmer._id,
      farmerName: r.farmerName,
      phone: r.farmer.phone,
      animalType: r.animalType,
      animalsCount: r.animalsCount,
      membersAttending: r.membersAttending,
      timeSlot: r.timeSlot,
      remarks: r.remarks,
      attendanceStatus: r.attendanceStatus,
    })),
  };
}

// Create new campaign (organizer = logged-in user; fields whitelisted)
export const createCampaign = async (req, res) => {
  try {
    const picked = pickCampaign(req.body || {}, { partial: false });
    if (picked.error) return res.status(400).json({ message: picked.error });

    const campaign = await Campaign.create({ ...picked.data, organizerDoctor: req.user.id });

    // notify all farmers (single notification doc, capped)
    (async () => {
      const farmers = await User.find({ role: "Farmer" }).select("_id").limit(MAX_NOTIFY).lean();
      await H.notify({
        userIds: farmers.map((f) => f._id),
        type: "campaign",
        title: "New awareness campaign",
        message: `${campaign.title}${campaign.location ? " at " + campaign.location : ""}`,
        data: { campaignId: String(campaign._id) },
      });
    })().catch(() => {});

    res.status(201).json({ ...campaign.toObject(), status: H.computeStatus(campaign) });
  } catch (err) {
    console.error("Create campaign error:", err);
    res.status(400).json({ message: "Error creating campaign" });
  }
};

// Active campaigns for farmers (hidden excluded; optional ?page&limit)
export const getActiveCampaigns = async (req, res) => {
  try {
    const { paged, skip, limit } = H.parsePaging(req);
    const filter = { isActive: true, ...visible };
    let q = Campaign.find(filter).sort({ _id: 1 });
    if (paged) {
      H.setTotal(res, await Campaign.countDocuments(filter));
      q = q.skip(skip).limit(limit);
    }
    const campaigns = await q.lean();
    const now = new Date();
    const withOrg = await withOrganizers(campaigns);
    res.json(withOrg.map((c) => ({ ...c, progress: progressOf(c, now), status: H.computeStatus(c, now) })));
  } catch (err) {
    console.error("Active campaigns error:", err);
    res.status(500).json({ message: "Error fetching campaigns" });
  }
};

// Doctor: my campaigns with engagement
export const getMyCampaigns = async (req, res) => {
  try {
    const { skip, limit } = H.parsePaging(req, { force: true });
    const filter = { organizerDoctor: req.user.id };
    const [total, campaigns] = await Promise.all([
      Campaign.countDocuments(filter),
      Campaign.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ]);
    H.setTotal(res, total);
    const stats = await CampaignRegistration.aggregate([
      { $match: { campaign: { $in: campaigns.map((c) => c._id) } } },
      {
        $group: {
          _id: "$campaign",
          registrationsCount: { $sum: 1 },
          attendedCount: { $sum: { $cond: [{ $eq: ["$attendanceStatus", "attended"] }, 1, 0] } },
        },
      },
    ]);
    const sm = new Map(stats.map((s) => [String(s._id), s]));
    const now = new Date();
    res.json(
      campaigns.map((c) => {
        const s = sm.get(String(c._id));
        return {
          ...c,
          participants: c.participants || 0,
          registrationsCount: s ? s.registrationsCount : 0,
          attendedCount: s ? s.attendedCount : 0,
          progress: progressOf(c, now),
          status: H.computeStatus(c, now),
        };
      })
    );
  } catch (err) {
    console.error("My campaigns error:", err);
    res.status(500).json({ message: "Error fetching campaigns" });
  }
};

// Doctor campaign history (route guard makes this owner/Admin only)
export const getDoctorHistory = async (req, res) => {
  try {
    const { doctorId } = req.params;
    if (!H.isId(doctorId)) return res.status(400).json({ message: "Invalid doctor id" });
    const history = await DoctorHistory.find({ doctor: doctorId }).sort({ createdAt: -1 });
    res.json(history);
  } catch (err) {
    res.status(500).json({ message: "Error fetching doctor history" });
  }
};

// Move one campaign to history (keeps a registrations snapshot) and delete it
async function archiveCampaign(campaign) {
  const registrationsSummary = await snapshotRegistrations(campaign);
  await DoctorHistory.create({
    doctor: campaign.organizerDoctor,
    campaignData: { ...campaign.toObject(), status: H.computeStatus(campaign) },
    registrationsSummary,
  });
  await Campaign.deleteOne({ _id: campaign._id });
}

// Cron: auto move expired campaigns to history
export const autoDeleteExpiredCampaigns = async () => {
  try {
    const now = new Date();
    const expired = await Campaign.find({ endDate: { $lt: now }, isActive: true });
    for (const campaign of expired) {
      try {
        await archiveCampaign(campaign);
      } catch (e) {
        console.error("Archive campaign failed:", campaign._id, e.message);
      }
    }
    if (expired.length > 0) console.log(`${expired.length} expired campaigns moved to history.`);
  } catch (err) {
    console.error("Error in auto-delete campaigns:", err);
  }
};

// Update campaign (owner or Admin; whitelisted fields)
export const updateCampaign = async (req, res) => {
  try {
    const { id } = req.params;
    if (!H.isId(id)) return res.status(400).json({ message: "Invalid campaign id" });
    const campaign = await Campaign.findById(id);
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    if (!isAdmin(req) && String(campaign.organizerDoctor) !== req.user.id) {
      return res.status(403).json({ message: "You can only edit your own campaigns" });
    }
    const picked = pickCampaign(req.body || {}, { partial: true });
    if (picked.error) return res.status(400).json({ message: picked.error });
    const data = picked.data;
    const start = data.startDate || campaign.startDate;
    const end = data.endDate || campaign.endDate;
    if (end < start) return res.status(400).json({ message: "endDate cannot be before startDate" });
    if (data.maxParticipants && data.maxParticipants < (campaign.participants || 0)) {
      return res.status(400).json({ message: "maxParticipants cannot be below current participants" });
    }
    const unset = {};
    if ("maxParticipants" in data && data.maxParticipants === undefined) {
      delete data.maxParticipants;
      unset.maxParticipants = 1;
    }
    const update = { $set: data };
    if (Object.keys(unset).length) update.$unset = unset;
    const updated = await Campaign.findByIdAndUpdate(id, update, { new: true });

    registeredFarmerIds(id)
      .then((ids) =>
        H.notify({
          userIds: ids,
          type: "campaign",
          title: "Campaign updated",
          message: `"${updated.title}" details were updated. Please check the latest schedule.`,
          data: { campaignId: id },
        })
      )
      .catch(() => {});

    res.json({ ...updated.toObject(), status: H.computeStatus(updated) });
  } catch (err) {
    console.error("Update campaign error:", err);
    res.status(500).json({ message: "Error updating campaign" });
  }
};

// Delete campaign = move to history (owner or Admin)
export const deleteCampaign = async (req, res) => {
  try {
    const { id } = req.params;
    if (!H.isId(id)) return res.status(400).json({ message: "Invalid campaign id" });
    const campaign = await Campaign.findById(id);
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    if (!isAdmin(req) && String(campaign.organizerDoctor) !== req.user.id) {
      return res.status(403).json({ message: "You can only delete your own campaigns" });
    }
    const farmerIds = await registeredFarmerIds(id);
    await archiveCampaign(campaign);
    H.notify({
      userIds: farmerIds,
      type: "campaign",
      title: "Campaign cancelled",
      message: `"${campaign.title}" has been cancelled or removed by the organizer.`,
      data: { campaignId: id },
    });
    res.json({ message: "Campaign moved to history" });
  } catch (err) {
    console.error("Delete campaign error:", err);
    res.status(500).json({ message: "Error deleting campaign" });
  }
};

// Registrations for a campaign (organizing doctor or Admin). Read-only: no write side effects.
export const getCampaignRegistrations = async (req, res) => {
  try {
    const { campaignId } = req.params;
    if (!H.isId(campaignId)) return res.status(400).json({ message: "Invalid campaign id" });
    const campaign = await Campaign.findById(campaignId).select("organizerDoctor participants maxParticipants").lean();
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    if (!isAdmin(req) && String(campaign.organizerDoctor) !== req.user.id) {
      return res.status(403).json({ message: "Only the organizing doctor can view registrations" });
    }
    const regs = await CampaignRegistration.find({ campaign: campaignId }).sort({ createdAt: -1 }).lean();
    res.json({
      participants: campaign.participants || 0,
      maxParticipants: campaign.maxParticipants,
      registrationsCount: regs.length,
      attendedCount: regs.filter((r) => r.attendanceStatus === "attended").length,
      registrations: await enrichRegistrations(regs),
    });
  } catch (err) {
    console.error("Error in getCampaignRegistrations:", err);
    res.status(500).json({ message: "Error fetching registrations" });
  }
};

export const getCampaignCountByDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    if (!H.isId(doctorId)) return res.status(400).json({ message: "Invalid doctor id" });
    const count = await Campaign.countDocuments({ organizerDoctor: doctorId });
    res.json({ total: count });
  } catch (err) {
    res.status(500).json({ message: "Error fetching campaign count" });
  }
};

export const getRecentCampaignsByDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    if (!H.isId(doctorId)) return res.status(400).json({ message: "Invalid doctor id" });
    const filter = { organizerDoctor: doctorId };
    if (!(req.user && (req.user.role === "Admin" || req.user.id === doctorId))) Object.assign(filter, visible);
    const campaigns = await Campaign.find(filter).sort({ createdAt: -1 }).limit(5).lean();
    const now = new Date();
    res.json(campaigns.map((c) => ({ ...c, status: H.computeStatus(c, now) })));
  } catch (err) {
    res.status(500).json({ message: "Error fetching recent campaigns" });
  }
};
