import cron from "node-cron";
import mongoose from "mongoose";
import ConsultationRequest from "../models/Common/consultationRequestModel.js";
import Notification from "../models/Common/notificationModel.js";
import Campaign from "../models/Common/campaignModel.js";
import CampaignRegistration from "../models/Farmer/FarmerCampaginRegisteration.js";
import Farmer from "../models/Farmer/FarmerModel.js";
import Doctor from "../models/Doctor/DoctorModel.js";
import Animal from "../models/Farmer/Animal.js";
import { notifyUsers } from "./notify.js";

const HOUR = 3600 * 1000;
const istDay = (d) => new Date(d.getTime() + 5.5 * HOUR).toISOString().slice(0, 10);

// "10:30", "9:05", "10:30 AM", "2 PM" -> minutes since midnight (null if unparseable)
const parseTime = (t) => {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i.exec(String(t || "").trim());
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = parseInt(m[2] || "0", 10);
  if (m[3]) {
    const pm = m[3].toLowerCase() === "pm";
    if (pm && h < 12) h += 12;
    if (!pm && h === 12) h = 0;
  }
  return h > 23 || min > 59 ? null : h * 60 + min;
};
// consultation date (calendar day, IST) + startTime -> absolute instant
const startInstant = (c) => {
  const mins = parseTime(c.startTime);
  if (mins === null || !c.date) return null;
  const hh = String(Math.floor(mins / 60)).padStart(2, "0");
  const mm = String(mins % 60).padStart(2, "0");
  return new Date(`${istDay(new Date(c.date))}T${hh}:${mm}:00+05:30`);
};

// Consultation + follow-up reminders (farmer and doctor).
// Dedupe: reminderSentAt (day before) / soonReminderSentAt (within 1h) / followUpReminderSentAt, claimed atomically.
export async function runConsultationReminders(now = new Date()) {
  const tomorrow = istDay(new Date(now.getTime() + 24 * HOUR));
  let sent = 0;

  const window = { $gte: new Date(now.getTime() - 24 * HOUR), $lte: new Date(now.getTime() + 72 * HOUR) };
  const candidates = await ConsultationRequest.find({
    $or: [
      { status: "approved", date: window },
      { status: "follow_up", followUpDate: window },
    ],
  }).limit(1000);
  if (!candidates.length) return 0;

  const farmers = await Farmer.find({ _id: { $in: candidates.map((c) => c.farmerId) } }).select("userId fullName").lean();
  const doctors = await Doctor.find({ userId: { $in: candidates.map((c) => c.doctorId) } }).select("userId fullName").lean();
  const farmerBy = new Map(farmers.map((f) => [String(f._id), f]));
  const doctorBy = new Map(doctors.map((d) => [String(d.userId), d]));

  const both = async (c, title, farmerMsg, doctorMsg) => {
    const f = farmerBy.get(String(c.farmerId));
    const data = { kind: "consultation-reminder", consultationId: String(c._id) };
    if (f) await notifyUsers({ userIds: [f.userId], type: "reminder", title, message: farmerMsg, data });
    await notifyUsers({ userIds: [c.doctorId], type: "reminder", title, message: doctorMsg, data });
  };

  for (const c of candidates) {
    try {
      const f = farmerBy.get(String(c.farmerId));
      const d = doctorBy.get(String(c.doctorId));
      const fName = (f && f.fullName) || "a farmer";
      const dName = (d && d.fullName) || "your doctor";

      if (c.status === "approved") {
        const start = startInstant(c);
        if (!start) continue;
        const diff = start.getTime() - now.getTime();
        if (diff > 0 && diff <= HOUR && !c.soonReminderSentAt) {
          // claim first (atomic) so overlapping runs cannot double-send
          const claimed = await ConsultationRequest.findOneAndUpdate({ _id: c._id, soonReminderSentAt: null }, { soonReminderSentAt: now });
          if (claimed) {
            await both(c, "Consultation starting soon", `Your consultation with Dr. ${dName} starts at ${c.startTime}.`, `Your consultation with ${fName} starts at ${c.startTime}.`);
            sent++;
          }
        } else if (diff > 0 && istDay(start) === tomorrow && !c.reminderSentAt) {
          const claimed = await ConsultationRequest.findOneAndUpdate({ _id: c._id, reminderSentAt: null }, { reminderSentAt: now });
          if (claimed) {
            await both(c, "Consultation tomorrow", `Reminder: consultation with Dr. ${dName} tomorrow at ${c.startTime}.`, `Reminder: consultation with ${fName} tomorrow at ${c.startTime}.`);
            sent++;
          }
        }
      } else if (c.status === "follow_up" && c.followUpDate && istDay(new Date(c.followUpDate)) === tomorrow && !c.followUpReminderSentAt) {
        const claimed = await ConsultationRequest.findOneAndUpdate({ _id: c._id, followUpReminderSentAt: null }, { followUpReminderSentAt: now });
        if (claimed) {
          await both(c, "Follow-up tomorrow", `Reminder: follow-up with Dr. ${dName} is due tomorrow.`, `Reminder: follow-up with ${fName} is due tomorrow.`);
          sent++;
        }
      }
    } catch (err) {
      console.error("Consultation reminder failed:", c._id, err.message);
    }
  }
  return sent;
}

// Campaign reminders: the day before a campaign starts, to registered farmers. Read-only on Campaign /
// Registration; de-duplicated by checking for an existing notification carrying data.campaignId.
export async function runCampaignReminders(now = new Date()) {
  const tomorrow = istDay(new Date(now.getTime() + 24 * HOUR));
  let sent = 0;
  const campaigns = await Campaign.find({
    isActive: true,
    isHidden: { $ne: true },
    status: { $ne: "completed" },
    startDate: { $gte: new Date(now.getTime()), $lte: new Date(now.getTime() + 72 * HOUR) },
  }).limit(200);

  for (const camp of campaigns) {
    try {
      if (istDay(new Date(camp.startDate)) !== tomorrow) continue;
      if (await Notification.exists({ type: "campaign", "data.kind": "campaign-reminder", "data.campaignId": String(camp._id) })) continue;
      const regs = await CampaignRegistration.find({ campaign: camp._id, attendanceStatus: "registered" }).select("farmer").lean();
      if (!regs.length) continue;
      await notifyUsers({
        userIds: regs.map((r) => r.farmer),
        type: "campaign",
        title: "Campaign tomorrow",
        message: `Reminder: "${camp.title}" starts tomorrow${camp.location ? ` at ${camp.location}` : ""}${camp.startTime ? ` (${camp.startTime})` : ""}.`,
        data: { kind: "campaign-reminder", campaignId: String(camp._id), date: tomorrow },
      });
      sent++;
    } catch (err) {
      console.error("Campaign reminder failed:", camp._id, err.message);
    }
  }
  return sent;
}

// Vaccination reminders: ONE summary notification per farmer per (IST) day for vaccinations due within
// the next 3 days or overdue by up to 7 days (not superseded by a later dose). De-duplicated by checking
// for an existing notification with data.kind + data.date for that user.
export async function runVaccinationReminders(now = new Date()) {
  const today = istDay(now);
  const dayNum = (d) => Math.floor((new Date(d).getTime() + 5.5 * HOUR) / (24 * HOUR));
  const todayNum = dayNum(now);
  let sent = 0;

  const animals = await Animal.find({
    isActive: true,
    vaccinations: { $elemMatch: { nextDueDate: { $gte: new Date(now.getTime() - 9 * 24 * HOUR), $lte: new Date(now.getTime() + 5 * 24 * HOUR) } } },
  }).select("owner name vaccinations").limit(5000);

  const byOwner = new Map();
  for (const a of animals) {
    for (const v of Animal.pendingVaccinations(a)) {
      const left = dayNum(v.nextDueDate) - todayNum;
      if (left < -7 || left > 3) continue;
      const key = String(a.owner);
      if (!byOwner.has(key)) byOwner.set(key, []);
      byOwner.get(key).push({ animal: a.name, vaccine: v.vaccine, due: new Date(v.nextDueDate) });
    }
  }

  for (const [userId, items] of byOwner) {
    try {
      if (await Notification.exists({ userIds: userId, type: "reminder", "data.kind": "vaccination", "data.date": today })) continue;
      items.sort((x, y) => x.due - y.due);
      const shown = items.slice(0, 3).map((i) => `${i.animal} (${i.vaccine})`).join(", ");
      const more = items.length > 3 ? ` and ${items.length - 3} more` : "";
      await notifyUsers({
        userIds: [userId],
        type: "reminder",
        title: "Vaccination due",
        message: `Vaccination due or overdue: ${shown}${more}.`,
        data: { kind: "vaccination", date: today, count: items.length },
      });
      sent++;
    } catch (err) {
      console.error("Vaccination reminder failed:", userId, err.message);
    }
  }
  return sent;
}

// Daily 08:30 India time. Same safety pattern as the hourly job.
cron.schedule("30 8 * * *", async () => {
  try {
    if (mongoose.connection.readyState !== 1) {
      console.warn("Vaccination reminders skipped: database not connected");
      return;
    }
    const n = await runVaccinationReminders();
    if (n) console.log(`Vaccination reminders sent: ${n}`);
  } catch (err) {
    console.error("Vaccination reminder job failed:", err.message);
  }
}, { timezone: "Asia/Kolkata" });

// Hourly (on the hour, India time). Skips when the DB is not connected and never throws.
cron.schedule("0 * * * *", async () => {
  try {
    if (mongoose.connection.readyState !== 1) {
      console.warn("Reminders skipped: database not connected");
      return;
    }
    const a = await runConsultationReminders();
    const b = await runCampaignReminders();
    if (a || b) console.log(`Reminders sent: consultations=${a} campaigns=${b}`);
  } catch (err) {
    console.error("Reminder job failed:", err.message);
  }
}, { timezone: "Asia/Kolkata" });
