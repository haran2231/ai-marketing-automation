import mongoose from "mongoose";

const emailLogSchema = new mongoose.Schema(
  {
    enrollment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "JourneyEnrollment",
      required: true,
    },
    journey: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Journey",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    toEmail: { type: String, required: true },
    subject: { type: String, required: true },
    stepIndex: { type: Number, required: true },
    status: {
      type: String,
      enum: ["sent", "failed"],
      default: "sent",
    },
    attempts: { type: Number, default: 1 },
    lastError: { type: String, default: "" },
    sentAt: { type: Date },
  },
  { timestamps: true }
);

// Guarantees one log entry per enrollment + step (duplicate-email prevention)
emailLogSchema.index({ enrollment: 1, stepIndex: 1 }, { unique: true });

export default mongoose.model("EmailLog", emailLogSchema);