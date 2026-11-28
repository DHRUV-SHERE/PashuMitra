// models/Admin.js
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const adminSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }
}, { timestamps: true });

const isHashed = (v) => typeof v === "string" && v.startsWith("$2");

// Hash the password whenever it is set/modified (skip if already a bcrypt hash)
adminSchema.pre("save", async function (next) {
  try {
    if (this.isModified("password") && !isHashed(this.password)) {
      this.password = await bcrypt.hash(this.password, 10);
    }
    next();
  } catch (err) {
    next(err);
  }
});

adminSchema.statics.isHashed = isHashed;

module.exports = mongoose.model("Admin", adminSchema);
