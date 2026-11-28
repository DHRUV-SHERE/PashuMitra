// controllers/userController.js
const User = require('../models/UserModel');
const Farmer = require('../models/Farmer/FarmerModel');
const bcrypt = require('bcrypt');       // Adjust paths as necessary
const Doctor = require("../models/Doctor/DoctorModel");
const Store = require("../models/MedicalStore/StoreModel");
const { signToken } = require("../middleware/auth");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isProd = process.env.NODE_ENV === "production";

// Returns an error message, or null when email/password/phone are acceptable
const validateCredentials = ({ email, password, phone }) => {
  if (typeof email !== "string" || !EMAIL_RE.test(email.trim())) return "A valid email is required";
  if (typeof password !== "string" || password.length < 8) return "Password must be at least 8 characters long";
  if (phone === undefined || phone === null || String(phone).trim() === "") return "Phone is required";
  return null;
};

const registrationFailed = (res, label, error) => {
  console.error(label, error);
  if (error && error.code === 11000) return res.status(400).json({ message: "User already exists" });
  if (error && error.name === "ValidationError") {
    return res.status(400).json({ message: "Invalid registration data", ...(isProd ? {} : { error: error.message }) });
  }
  return res.status(500).json({ message: "Registration failed", ...(isProd ? {} : { error: error.message }) });
};

exports.registerDoctor = async (req, res) => {
  try {
    const credError = validateCredentials(req.body || {});
    if (credError) return res.status(400).json({ message: credError });
    const { email, password, phone, fullName, specialization, hospitalname, experience, state, city } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email: String(email).trim() });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create User
    const newUser = await User.create({
      email: String(email).trim(),
      password: hashedPassword,
      phone,
      role: "Doctor",
      fullName
    });

    // Create Doctor
    const newDoctor = await Doctor.create({
      userId: newUser._id,
      fullName,
      specialization,
      hospitalname,
      experience,
      state,
      city
    });

    res.status(201).json({ message: "Doctor registered", userId: newUser._id });
  } catch (error) {
    registrationFailed(res, "Doctor registration error:", error);
  }
};

exports.registerFarmer = async (req, res) => {
  try {
    const credError = validateCredentials(req.body || {});
    if (credError) return res.status(400).json({ message: credError });
    const { email, password, phone, role, fullName } = req.body;
    const { address, village, city, state, pincode } = req.body;

    const existingUser = await User.findOne({ email: String(email).trim() });
    if (existingUser) return res.status(400).json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      email: String(email).trim(),
      password: hashedPassword,
      phone,
      role: "Farmer",
      fullName
    });

    const newFarmer = await Farmer.create({
      userId: newUser._id,
      fullName,
      address,
      village,
      city,
      state,
      pincode
    });


    res.status(201).json({ message: "Farmer registered", userId: newUser._id });
  } catch (error) {
    registrationFailed(res, "Farmer registration error:", error);
  }
};

exports.registerStore = async (req, res) => {
  try {
    const credError = validateCredentials(req.body || {});
    if (credError) return res.status(400).json({ message: credError });
    const { email, password, phone, role, storeName, ownerName, address, city, state, pincode, established, specialization } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email: String(email).trim() });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // ✅ Use storeName as fullName (since you're not collecting fullName separately)
    const newUser = await User.create({
      email: String(email).trim(),
      password: hashedPassword,
      phone,
      role: "MedicalStore",
      fullName: storeName
    });

    const newStore = await Store.create({
      userId: newUser._id,
      storeName,
      ownerName,
      specialization,
      established,
      address,
      state,
      city,
      pincode
    });

    res.status(201).json({ message: "Store registered", userId: newUser._id });
  } catch (error) {
    registrationFailed(res, "Store registration error:", error);
  }
};

exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.trim() });
    // Same response for unknown user and wrong password (no account enumeration)
    const isMatch = user ? await bcrypt.compare(password, user.password) : false;
    if (!isMatch) return res.status(401).json({ message: "Invalid credentials" });

    const token = signToken(user._id, user.role);
    const safeUser = user.toObject();
    delete safeUser.password;

    res.status(200).json({ message: "Login successful", token, user: safeUser });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Login failed" });
  }
};
