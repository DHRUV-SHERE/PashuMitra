import cron from "node-cron";
import mongoose from "mongoose";
import Medicine from "../models/MedicalStore/Medicine.js";
import Notification from "../models/Common/notificationModel.js";
import { notifyUsers } from "./notify.js";
import { parseExpiry } from "./expiry.js";

const DAY = 24 * 3600 * 1000;
const istDay = (d) => new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
const preview = (names) => names.slice(0, 5).join(", ") + (names.length > 5 ? ` and ${names.length - 5} more` : "");

// At most one notification per store, per kind, per (IST) day - checked against stored notification data
const alreadySent = (storeId, kind, day) =>
  Notification.exists({ userIds: storeId, type: "inventory", "data.kind": kind, "data.date": day });

// One pass over active stock; sends <= 2 summary notifications per store per day. Never throws.
export async function runInventoryAlerts(now = new Date()) {
  const day = istDay(now);
  const stores = new Map(); // storeId -> { out:[], low:[], expiring:[], expired:[] }
  const bucket = (id) => {
    if (!stores.has(id)) stores.set(id, { out: [], low: [], expiring: [], expired: [] });
    return stores.get(id);
  };

  const cursor = Medicine.find({ isActive: { $ne: false } }).select("storeId name quantity minStockLevel expiry").lean().cursor();
  for await (const m of cursor) {
    const b = bucket(String(m.storeId));
    const qty = m.quantity || 0;
    if (qty <= 0) b.out.push(m.name);
    else if (qty <= (m.minStockLevel ?? 10)) b.low.push(`${m.name} (${qty} left)`);

    const exp = parseExpiry(m.expiry);
    if (exp) {
      if (exp.getTime() < now.getTime()) b.expired.push(m.name);
      else if (exp.getTime() - now.getTime() <= 30 * DAY) b.expiring.push(`${m.name} (${istDay(exp)})`);
    }
  }

  let sent = 0;
  for (const [storeId, b] of stores) {
    try {
      if ((b.out.length || b.low.length) && !(await alreadySent(storeId, "stock", day))) {
        const parts = [];
        if (b.out.length) parts.push(`${b.out.length} out of stock: ${preview(b.out)}`);
        if (b.low.length) parts.push(`${b.low.length} running low: ${preview(b.low)}`);
        await notifyUsers({
          userIds: [storeId], type: "inventory", title: "Stock alert",
          message: parts.join(". ") + ".",
          data: { kind: "stock", date: day, out: b.out.length, low: b.low.length },
        });
        sent++;
      }
      if ((b.expired.length || b.expiring.length) && !(await alreadySent(storeId, "expiry", day))) {
        const parts = [];
        if (b.expired.length) parts.push(`${b.expired.length} expired: ${preview(b.expired)}`);
        if (b.expiring.length) parts.push(`${b.expiring.length} expiring within 30 days: ${preview(b.expiring)}`);
        await notifyUsers({
          userIds: [storeId], type: "inventory", title: "Expiry alert",
          message: parts.join(". ") + ".",
          data: { kind: "expiry", date: day, expired: b.expired.length, expiring: b.expiring.length },
        });
        sent++;
      }
    } catch (err) {
      console.error("Inventory alert failed for store", storeId, err.message);
    }
  }
  return sent;
}

// Daily at 08:00 India time. Skips when the DB is not connected and never throws.
cron.schedule("0 8 * * *", async () => {
  try {
    if (mongoose.connection.readyState !== 1) {
      console.warn("Inventory alerts skipped: database not connected");
      return;
    }
    const n = await runInventoryAlerts();
    console.log(`Inventory alerts sent: ${n}`);
  } catch (err) {
    console.error("Inventory alert job failed:", err.message);
  }
}, { timezone: "Asia/Kolkata" });
