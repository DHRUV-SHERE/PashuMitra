import mongoose from "mongoose";

const querySchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String },
  subject: { type: String, required: true },
  message: { type: String, required: true },
  status: { type: String, enum: ["pending", "resolved"], default: "pending" }, // pending / resolved
  adminNote: { type: String },
  resolvedAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

querySchema.index({ status: 1, createdAt: -1 });

export default mongoose.model("Query", querySchema);
