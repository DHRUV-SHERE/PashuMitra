// Shared helpers for posts / docs / campaigns / reviews (CommonJS; importable from ESM too).
const mongoose = require("mongoose");
const cloudinary = require("cloudinary").v2;

const isId = (v) => mongoose.isValidObjectId(v) && String(v).length === 24;

// ---- notifications: wraps services/notify.js (owned by another module). Never throws.
let _notifyFn = null;
async function loadNotify() {
  if (_notifyFn) return _notifyFn;
  try {
    const mod = await import("./notify.js");
    const fn = mod.notifyUsers || (mod.default && mod.default.notifyUsers) || (typeof mod.default === "function" ? mod.default : null);
    if (typeof fn === "function") _notifyFn = fn;
  } catch (e) {
    /* notify service not available: skip silently */
  }
  return _notifyFn;
}
async function notify(payload) {
  try {
    const ids = [...new Set((payload.userIds || []).map(String))].filter(isId);
    if (!ids.length) return;
    const fn = await loadNotify();
    if (fn) await fn({ ...payload, userIds: ids });
  } catch (e) {
    console.warn("notify failed:", e.message);
  }
}

// ---- display-name resolution (User has no fullName: use role profiles)
async function resolveNames(userIds) {
  const ids = [...new Set((userIds || []).map(String))].filter(isId);
  const map = new Map();
  if (!ids.length) return map;
  const Farmer = require("../models/Farmer/FarmerModel");
  const Doctor = require("../models/Doctor/DoctorModel");
  const Store = require("../models/MedicalStore/StoreModel");
  const User = require("../models/UserModel");
  const [farmers, doctors, stores] = await Promise.all([
    Farmer.find({ userId: { $in: ids } }).select("userId fullName").lean(),
    Doctor.find({ userId: { $in: ids } }).select("userId fullName").lean(),
    Store.find({ userId: { $in: ids } }).select("userId storeName").lean(),
  ]);
  farmers.forEach((f) => f.fullName && map.set(String(f.userId), f.fullName));
  doctors.forEach((d) => d.fullName && map.set(String(d.userId), d.fullName));
  stores.forEach((s) => s.storeName && map.set(String(s.userId), s.storeName));
  const missing = ids.filter((i) => !map.has(i));
  if (missing.length) {
    const users = await User.find({ _id: { $in: missing } }).select("email").lean();
    users.forEach((u) => map.set(String(u._id), (u.email || "User").split("@")[0]));
  }
  return map;
}
async function resolveName(userId, role) {
  if (role === "Admin") return "Admin";
  const m = await resolveNames([userId]);
  return m.get(String(userId)) || "User";
}

// ---- cloudinary cleanup (best effort; returns true when something was destroyed)
async function destroyAsset(public_id, resource_type) {
  if (!public_id || !process.env.CLOUDINARY_API_SECRET) return false;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  const types = resource_type && resource_type !== "auto" ? [resource_type] : ["image", "video", "raw"];
  for (const t of types) {
    try {
      const r = await cloudinary.uploader.destroy(public_id, { resource_type: t, invalidate: true });
      if (r && r.result === "ok") return true;
    } catch (e) {
      console.warn("cloudinary destroy failed:", e.message);
    }
  }
  return false;
}

// ---- cheap in-memory TTL guard: returns true when the key has not been seen within ttlMs
const seen = new Map();
let lastSweep = Date.now();
function firstWithin(key, ttlMs) {
  const now = Date.now();
  if (now - lastSweep > 60000 || seen.size > 20000) {
    for (const [k, exp] of seen) if (exp <= now) seen.delete(k);
    if (seen.size > 20000) seen.clear();
    lastSweep = now;
  }
  const exp = seen.get(key);
  if (exp && exp > now) return false;
  seen.set(key, now + ttlMs);
  return true;
}

// ---- paging: paged only when page/limit present (unless force)
function parsePaging(req, { force = false, defLimit = 20 } = {}) {
  const hasParams = req.query.page !== undefined || req.query.limit !== undefined;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || (force ? 100 : defLimit)));
  return { paged: hasParams || force, page, limit, skip: (page - 1) * limit };
}
function setTotal(res, total) {
  res.set("X-Total-Count", String(total));
  res.set("Access-Control-Expose-Headers", "X-Total-Count");
}

function computeStatus(c, now = new Date()) {
  const s = c.startDate ? new Date(c.startDate) : null;
  const e = c.endDate ? new Date(c.endDate) : null;
  if (e && now > e) return "completed";
  if (s && now < s) return "upcoming";
  return "ongoing";
}

const trimStr = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);

module.exports = {
  isId, notify, resolveNames, resolveName, destroyAsset, firstWithin,
  parsePaging, setTotal, computeStatus, trimStr,
};
