// routes/userRoutes.js
const express = require('express');
const router = express.Router();
const User = require('../models/UserModel');
const Farmer = require('../models/Farmer/FarmerModel');
const Doctor = require('../models/Doctor/DoctorModel');
const Store = require('../models/MedicalStore/StoreModel');
const { loginUser } = require('../controllers/userController');
const userController = require('../controllers/userController');
const passwordController = require('../controllers/passwordController');
const { protect, requireRole, requireSelfOrAdmin } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimit');

router.post('/signup/farmer', userController.registerFarmer);
router.post('/signup/doctor', userController.registerDoctor);
router.post('/signup/store', userController.registerStore);
router.post('/login', authLimiter, loginUser);

// GET all doctors with their profile (2 queries total)
router.get('/doctors', protect, async (req, res) => {
  try {
    const doctors = await User.find({ role: "Doctor", status: { $ne: "deactivated" } }).select("-password");
    const profiles = await Doctor.find({ userId: { $in: doctors.map((u) => u._id) } });
    const byUser = new Map(profiles.map((p) => [String(p.userId), p]));

    res.json(doctors.map((user) => ({ ...user.toObject(), doctorProfile: byUser.get(String(user._id)) || null })));
  } catch (err) {
    console.error("Error in GET /doctors:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});
// GET all users with their profiles
// Fetch all users (admin panel)
router.get("/", protect, requireRole("Admin"), async (req, res) => {
  try {
    const users = await User.find().select("-password");

    // One batched profile query per role instead of one query per user
    const idsOf = (role) => users.filter((u) => u.role === role).map((u) => u._id);
    const [farmers, doctors, stores] = await Promise.all([
      Farmer.find({ userId: { $in: idsOf("Farmer") } }),
      Doctor.find({ userId: { $in: idsOf("Doctor") } }),
      Store.find({ userId: { $in: idsOf("MedicalStore") } }),
    ]);
    const index = (docs) => new Map(docs.map((d) => [String(d.userId), d]));
    const maps = {
      Farmer: ["farmerProfile", index(farmers)],
      Doctor: ["doctorProfile", index(doctors)],
      MedicalStore: ["storeProfile", index(stores)],
    };

    const usersWithProfiles = users.map((user) => {
      const entry = maps[user.role];
      return {
        ...user.toObject(),
        id: user._id, // needed for React-Admin
        ...(entry ? { [entry[0]]: entry[1].get(String(user._id)) || null } : {}),
      };
    });

    res.json(usersWithProfiles);
  } catch (err) {
    console.error("Error in GET /users:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Change own password: { currentPassword, newPassword }. Wrong current password is a 400 (not 401) so
// the client does not treat it as an expired session.
router.post("/change-password", protect, userController.changePassword);

// Deactivate own account (soft): { password }. The account can no longer log in.
router.post("/deactivate-account", protect, userController.deactivateAccount);

// Fetch single user by ID (user profile)
router.get("/:id", protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.role === "Farmer") {
      const farmerData = await Farmer.findOne({ userId: user._id });
      return res.json({ ...user.toObject(), farmerProfile: farmerData });
    }

    if (user.role === "Doctor") {
      const doctorData = await Doctor.findOne({ userId: user._id });
      return res.json({ ...user.toObject(), doctorProfile: doctorData });
    }

    if (user.role === "MedicalStore") {
      const storeData = await Store.findOne({ userId: user._id });
      return res.json({ ...user.toObject(), storeProfile: storeData });
    }

    res.json(user); // fallback
  } catch (err) {
    console.error("Error in GET /:id:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// routes/userRoutes.js
router.put("/:id", protect, requireSelfOrAdmin("id"), async (req, res) => {
  try {
    const userId = req.params.id;

    if (req.body.email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(req.body.email))) {
      return res.status(400).json({ message: "A valid email is required" });
    }

    // Update User (common fields)
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        email: req.body.email,
        phone: req.body.phone,
      },
      { new: true, runValidators: true }
    ).select("-password");

    if (!updatedUser) return res.status(404).json({ message: "User not found" });

    let updatedProfile = null;

    if (updatedUser.role === "Farmer") {
      updatedProfile = await Farmer.findOneAndUpdate(
        { userId },
        {
          fullName: req.body.fullName,
          address: req.body.address,
          village: req.body.village,
          city: req.body.city,
          state: req.body.state,
          pincode: req.body.pincode,
          // optional profile picture URL (https only)
          ...(typeof req.body.avatarUrl === "string" && /^https:\/\//i.test(req.body.avatarUrl) ? { avatarUrl: req.body.avatarUrl } : {}),
        },
        { new: true, runValidators: true }
      );
    }

    if (updatedUser.role === "Doctor") {
      updatedProfile = await Doctor.findOneAndUpdate(
        { userId },
        {
          fullName: req.body.fullName,
          specialization: req.body.specialization,
          hospitalname: req.body.hospitalname,
          experience: req.body.experience,
          state: req.body.state,
          city: req.body.city,
          schedule: req.body.schedule, // <- add this line if not already present
          fee: req.body.fee,
        },
        { new: true, runValidators: true }
      );
    }

    if (updatedUser.role === "MedicalStore") {
      updatedProfile = await Store.findOneAndUpdate(
        { userId },
        {
          storeName: req.body.storeName,
          ownerName: req.body.ownerName,
          specialization: req.body.specialization,
          established: req.body.established,
          address: req.body.address,
          state: req.body.state,
          city: req.body.city,
          pincode: req.body.pincode,
        },
        { new: true, runValidators: true }
      );
    }
    // Combine for frontend
    const responseUser = {
      ...updatedUser.toObject(),
      [`${updatedUser.role.toLowerCase()}Profile`]: updatedProfile,
    };

    res.status(200).json({ message: "Profile updated", user: responseUser });
  } catch (err) {
    console.error("Update error:", err);
    res.status(500).json({ message: "Update failed", error: err.message });
  }
});

// Password reset routes
router.post('/forgot-password', authLimiter, passwordController.requestPasswordReset);
router.post('/reset-password', authLimiter, passwordController.verifyAndResetPassword);

module.exports = router;
