const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const User = require('../../models/UserModel');
const { invalidateUserStatus } = require('../../middleware/auth');
const Farmer = require('../../models/Farmer/FarmerModel');
const Doctor = require('../../models/Doctor/DoctorModel');
const Store = require('../../models/MedicalStore/StoreModel');
const UserVerification = require('../../models/Common/userVerificationModel');
const DoctorSchedule = require('../../models/Doctor/DoctorScheduleModel');
const MedicalSchedule = require('../../models/MedicalStore/MedicalScheduleModel');
const PasswordReset = require('../../models/Common/PasswordResetModel');
const Post = require('../../models/Common/postModel');
const DocBlog = require('../../models/Common/blogModel');
// ES-module models expose their model as `default` when required from CommonJS
const esm = (path) => require(path).default;
const ConsultationRequest = esm('../../models/Common/consultationRequestModel.js');
const ChatMessage = esm('../../models/Common/chatModel.js');
const Notification = esm('../../models/Common/notificationModel.js');
const Campaign = esm('../../models/Common/campaignModel.js');
const Medicine = esm('../../models/MedicalStore/Medicine.js');
const RegularMedicineOrder = esm('../../models/MedicalStore/MedicineOrder.js');
const CommunityMedicineOrder = esm('../../models/MedicalStore/CommunityMedicineOrder.js');
const Query = esm('../../models/Common/queryModel.js');

const TZ = 'Asia/Kolkata';
const ROLES = ['Farmer', 'Doctor', 'MedicalStore'];

router.get("/stats", async (req, res) => {
  try {
    const [totalFarmers, totalDoctors, totalStores, pendingVerifications] = await Promise.all([
      User.countDocuments({ role: "Farmer" }),
      User.countDocuments({ role: "Doctor" }),
      User.countDocuments({ role: "MedicalStore" }),
      UserVerification.countDocuments({ verificationStatus: "pending" }),
    ]);

    res.json({
      totalFarmers,
      totalDoctors,
      totalStores,
      pendingVerifications,
    });
  } catch (err) {
    console.error("Stats fetch error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// GET all users by role (Admin) - batched: 3 queries total regardless of user count
router.get('/users/:role', async (req, res) => {
  try {
    const role = req.params.role; // Farmer, Doctor, MedicalStore
    if (!ROLES.includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }
    const users = await User.find({ role }).select("-password");
    const ids = users.map((u) => u._id);

    const Profile = { Farmer, Doctor, MedicalStore: Store }[role];
    const profileKey = { Farmer: "farmerProfile", Doctor: "doctorProfile", MedicalStore: "storeProfile" }[role];

    const [profiles, verifications] = await Promise.all([
      Profile.find({ userId: { $in: ids } }),
      UserVerification.find({ userId: { $in: ids } }),
    ]);
    const profileBy = new Map(profiles.map((p) => [String(p.userId), p]));
    const verificationBy = new Map(verifications.map((v) => [String(v.userId), v]));

    res.json(users.map((user) => {
      const verification = verificationBy.get(String(user._id));
      return {
        ...user.toObject(),
        id: user._id, // needed for frontend tables
        [profileKey]: profileBy.get(String(user._id)) || null,
        verificationStatus: verification ? verification.verificationStatus : "not_submitted",
        isVerified: verification ? verification.isVerified : false,
      };
    }));
  } catch (err) {
    console.error("Error fetching users:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// PATCH /user/:id/status { status: 'active'|'suspended'|'deactivated', reason }
// Suspended / deactivated users are refused at login (existing sessions expire with their 7-day token).
router.patch('/user/:id/status', async (req, res) => {
  try {
    const { status, reason } = req.body || {};
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid user id" });
    if (!['active', 'suspended', 'deactivated'].includes(status)) {
      return res.status(400).json({ message: "status must be one of active, suspended, deactivated" });
    }
    const update = { status, statusChangedAt: new Date() };
    if (status === 'active') update.$unset = { statusReason: 1 };
    else if (typeof reason === 'string' && reason.trim()) update.statusReason = reason.trim().slice(0, 300);
    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true }).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    invalidateUserStatus(req.params.id);
    res.json({ message: `User ${status}`, user });
  } catch (err) {
    console.error("Update user status error:", err);
    res.status(500).json({ message: "Failed to update user status", error: err.message });
  }
});

// Removes everything a user owns so a hard delete leaves no orphans. Each step is isolated.
const cleanupUserData = async (user) => {
  const userId = user._id;
  const farmerProfile = user.role === "Farmer" ? await Farmer.findOne({ userId }).select("_id") : null;
  const steps = [
    () => Farmer.deleteMany({ userId }),
    () => Doctor.deleteMany({ userId }),
    () => Store.deleteMany({ userId }),
    () => UserVerification.deleteMany({ userId }),
    () => DoctorSchedule.deleteMany({ userId }),
    () => MedicalSchedule.deleteMany({ userId }),
    () => PasswordReset.deleteMany({ email: user.email }),
    () => Post.deleteMany({ author: userId }),
    () => DocBlog.deleteMany({ author: userId }),
    () => Campaign.deleteMany({ organizerDoctor: userId }),
    () => require('../../models/Farmer/Animal').deleteMany({ owner: userId }),
    () => ConsultationRequest.deleteMany(
      farmerProfile ? { $or: [{ doctorId: userId }, { farmerId: farmerProfile._id }] } : { doctorId: userId }
    ),
    () => ChatMessage.deleteMany({ $or: [{ doctorId: userId }, { farmerId: userId }] }),
    () => Medicine.deleteMany({ storeId: userId }),
    () => RegularMedicineOrder.deleteMany({ $or: [{ farmerId: userId }, { storeId: userId }] }),
    () => CommunityMedicineOrder.deleteMany({ $or: [{ farmerId: userId }, { storeId: userId }] }),
    // notifications: drop ones addressed only to this user, remove the user from shared ones
    () => Notification.updateMany({ userIds: userId }, { $pull: { userIds: userId, isReadBy: userId } }),
    () => Notification.deleteMany({ userIds: { $size: 0 } }),
  ];
  for (const step of steps) {
    try { await step(); } catch (e) { console.error("User cleanup step failed:", e.message); }
  }
};

// DELETE a user. Default = hard delete + cleanup of everything they own (existing admin-panel behaviour).
// Pass ?soft=true to deactivate instead (reversible via PATCH /user/:id/status).
router.delete('/user/:id', async (req, res) => {
  try {
    const userId = req.params.id;
    if (!mongoose.isValidObjectId(userId)) return res.status(400).json({ message: "Invalid user id" });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (String(req.query.soft) === 'true') {
      user.status = 'deactivated';
      user.statusReason = 'Removed by admin';
      user.statusChangedAt = new Date();
      await user.save();
      invalidateUserStatus(userId);
      return res.status(200).json({ message: "User deactivated" });
    }

    await cleanupUserData(user);
    await User.findByIdAndDelete(userId);
    invalidateUserStatus(userId);

    res.status(200).json({ message: "User deleted successfully" });
  } catch (err) {
    console.error("Delete user error:", err);
    res.status(500).json({ message: "Failed to delete user", error: err.message });
  }
});

// ---------------------------------------------------------------------------------------------
// Analytics: GET /analytics/overview?range=30
// ---------------------------------------------------------------------------------------------
const istDate = (d) => new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

router.get('/analytics/overview', async (req, res) => {
  try {
    const range = Math.min(Math.max(parseInt(req.query.range, 10) || 30, 1), 365);
    const since = new Date(Date.now() - range * 24 * 3600 * 1000);
    // continuous list of IST dates covering the range
    const days = [];
    for (let i = range - 1; i >= 0; i--) days.push(istDate(new Date(Date.now() - i * 24 * 3600 * 1000)));
    const byDay = (field) => ({ $dateToString: { format: '%Y-%m-%d', date: field, timezone: TZ } });

    const [
      usersAgg, consAgg, regOrdAgg, comOrdAgg,
      userTotals, consStatus, regStatus, comStatus,
      pendingVerifications, openQueries, topDocAgg, topRegStoreAgg, topComStoreAgg,
    ] = await Promise.all([
      User.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: { d: byDay('$createdAt'), r: '$role' }, n: { $sum: 1 } } },
      ]),
      ConsultationRequest.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: byDay('$createdAt'), count: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } } } },
      ]),
      RegularMedicineOrder.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: byDay('$createdAt'), count: { $sum: 1 } } },
      ]),
      CommunityMedicineOrder.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: byDay('$createdAt'), count: { $sum: 1 } } },
      ]),
      User.aggregate([{ $group: { _id: '$role', n: { $sum: 1 } } }]),
      ConsultationRequest.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
      RegularMedicineOrder.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
      CommunityMedicineOrder.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
      UserVerification.countDocuments({ verificationStatus: 'pending' }),
      Query.countDocuments({ status: 'pending' }),
      ConsultationRequest.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: '$doctorId', completed: { $sum: 1 } } },
        { $sort: { completed: -1 } },
        { $limit: 5 },
        { $lookup: { from: Doctor.collection.name, localField: '_id', foreignField: 'userId', as: 'p' } },
        { $project: { completed: 1, name: { $arrayElemAt: ['$p.fullName', 0] }, ratingAvg: { $arrayElemAt: ['$p.ratingAvg', 0] } } },
      ]),
      RegularMedicineOrder.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: '$storeId', completedOrders: { $sum: 1 } } },
      ]),
      CommunityMedicineOrder.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: '$storeId', completedOrders: { $sum: 1 } } },
      ]),
    ]);

    // time series, zero-filled
    const usersMap = new Map();
    usersAgg.forEach((r) => {
      const row = usersMap.get(r._id.d) || { Farmer: 0, Doctor: 0, MedicalStore: 0 };
      if (row[r._id.r] !== undefined) row[r._id.r] += r.n;
      usersMap.set(r._id.d, row);
    });
    const consMap = new Map(consAgg.map((r) => [r._id, r]));
    const ordMap = new Map();
    [...regOrdAgg, ...comOrdAgg].forEach((r) => ordMap.set(r._id, (ordMap.get(r._id) || 0) + r.count));

    const usersByDay = days.map((date) => ({ date, Farmer: 0, Doctor: 0, MedicalStore: 0, ...(usersMap.get(date) || {}) }));
    const consultationsByDay = days.map((date) => ({ date, count: (consMap.get(date) || {}).count || 0, completed: (consMap.get(date) || {}).completed || 0 }));
    const ordersByDay = days.map((date) => ({ date, count: ordMap.get(date) || 0 }));

    const toObj = (agg) => agg.reduce((o, r) => ({ ...o, [r._id]: r.n }), {});
    const users = toObj(userTotals);
    const consultations = toObj(consStatus);
    const orderStatus = {};
    [...regStatus, ...comStatus].forEach((r) => { orderStatus[r._id] = (orderStatus[r._id] || 0) + r.n; });
    const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);

    // completion rate = completed / consultations that were ever accepted (approved + follow_up + completed)
    const accepted = (consultations.approved || 0) + (consultations.follow_up || 0) + (consultations.completed || 0);
    const consultationCompletionRate = accepted ? Math.round(((consultations.completed || 0) / accepted) * 1000) / 10 : null;

    // top stores: merge regular + community completed counts, then resolve names in one query
    const storeTotals = new Map();
    [...topRegStoreAgg, ...topComStoreAgg].forEach((r) => storeTotals.set(String(r._id), (storeTotals.get(String(r._id)) || 0) + r.completedOrders));
    const topStoreIds = [...storeTotals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const storeProfiles = await Store.find({ userId: { $in: topStoreIds.map(([id]) => id) } }).select('userId storeName').lean();
    const storeName = new Map(storeProfiles.map((s) => [String(s.userId), s.storeName]));

    res.json({
      range,
      usersByDay,
      consultationsByDay,
      ordersByDay,
      totals: {
        users: { ...users, total: sum(users) },
        consultations: { ...consultations, total: sum(consultations) },
        orders: { ...orderStatus, total: sum(orderStatus) },
        pendingVerifications,
        openQueries,
      },
      consultationCompletionRate, // percent (one decimal) or null when nothing has been accepted yet
      topDoctors: topDocAgg.map((d) => ({ userId: d._id, name: d.name || 'Unknown doctor', completed: d.completed, ratingAvg: d.ratingAvg ?? null })),
      topStores: topStoreIds.map(([id, completedOrders]) => ({ userId: id, name: storeName.get(id) || 'Unknown store', completedOrders })),
    });
  } catch (err) {
    console.error('Analytics error:', err);
    res.status(500).json({ message: 'Failed to load analytics', error: err.message });
  }
});

// ---------------------------------------------------------------------------------------------
// Contact-form messages: GET /queries?status&page&limit, PATCH /queries/:id, DELETE /queries/:id
// ---------------------------------------------------------------------------------------------
router.get('/queries', async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const filter = {};
    if (['pending', 'resolved'].includes(req.query.status)) filter.status = req.query.status;

    const [data, total] = await Promise.all([
      Query.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Query.countDocuments(filter),
    ]);
    res.json({ success: true, data, page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    console.error('Error fetching queries:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch queries' });
  }
});

router.patch('/queries/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid id' });
    const { status, adminNote } = req.body || {};
    const update = {};
    if (status !== undefined) {
      if (!['pending', 'resolved'].includes(status)) return res.status(400).json({ success: false, message: "status must be 'pending' or 'resolved'" });
      update.status = status;
      update.resolvedAt = status === 'resolved' ? new Date() : null;
    }
    if (adminNote !== undefined) {
      if (typeof adminNote !== 'string') return res.status(400).json({ success: false, message: 'adminNote must be a string' });
      update.adminNote = adminNote.trim().slice(0, 1000);
    }
    if (!Object.keys(update).length) return res.status(400).json({ success: false, message: 'Nothing to update' });

    const doc = await Query.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!doc) return res.status(404).json({ success: false, message: 'Query not found' });
    res.json({ success: true, data: doc });
  } catch (err) {
    console.error('Error updating query:', err);
    res.status(500).json({ success: false, message: 'Failed to update query' });
  }
});

router.delete('/queries/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid id' });
    const doc = await Query.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Query not found' });
    res.json({ success: true, message: 'Query deleted' });
  } catch (err) {
    console.error('Error deleting query:', err);
    res.status(500).json({ success: false, message: 'Failed to delete query' });
  }
});

module.exports = router;
