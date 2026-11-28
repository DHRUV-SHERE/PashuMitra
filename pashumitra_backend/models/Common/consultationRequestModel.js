// consultationRequestModel.js - UPDATED
import mongoose from "mongoose";

const ConsultationRequestSchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor_User",
      required: true,
    },
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Farmer_User",
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: {
      type: String,
    },
    fee: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "completed", "follow_up"],
      default: "pending",
    },
    // NEW FIELDS FOR CONSULTATION MANAGEMENT
    consultationNotes: {
      type: String,
      default: "",
    },
    diagnosis: {
      type: String,
      default: "",
    },
    treatmentPlan: {
      type: String,
      default: "",
    },
    nextSteps: {
      type: String,
      default: "",
    },
    followUpDate: {
      type: Date,
    },
    followUpRequired: {
      type: Boolean,
      default: false,
    },
    medicationsPrescribed: [{
      name: String,
      dosage: String,
      duration: String,
      instructions: String
    }],
    consultationDuration: {
      type: Number, // in minutes
      default: 0
    },
    symptoms: {
      type: String,
      default: ""
    },
    animalDetails: {
      animalType: String,
      animalBreed: String,
      animalAge: String
    },
    animalId: { type: mongoose.Schema.Types.ObjectId, ref: "Animal" },
    recommendations: {
      type: String,
      default: ""
    },
    completedAt: { type: Date },
    followUpNotes: { type: String, default: "" },
    followUpScheduledAt: { type: Date },
    // reminder de-duplication (services/reminderCron.js)
    reminderSentAt: { type: Date },
    soonReminderSentAt: { type: Date },
    followUpReminderSentAt: { type: Date }
  },
  { timestamps: true }
);

ConsultationRequestSchema.index({ doctorId: 1, status: 1, date: 1 });
ConsultationRequestSchema.index({ farmerId: 1, createdAt: -1 });

export default mongoose.model("ConsultationRequest", ConsultationRequestSchema);