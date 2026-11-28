const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  phone: { type: String, required: true },
  role: { type: String, enum: ["Farmer", "MedicalStore", "Doctor"], required: true },
  // Account state: suspended/deactivated users cannot log in
  status: { type: String, enum: ["active", "suspended", "deactivated"], default: "active" },
  statusReason: { type: String },
  statusChangedAt: { type: Date },
}, { timestamps: true });

userSchema.index({ role: 1 });
userSchema.index({ status: 1 });

module.exports = mongoose.model('User', userSchema);
