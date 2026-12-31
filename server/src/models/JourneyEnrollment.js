import mongoose from "mongoose";

const journeyEnrollmentSchema = new mongoose.Schema(
  {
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
    triggerEvent: {
      type: String,
      required: true,
    },
    currentStepIndex: {
      type: Number,
      default: 0,
    },
    nextRunAt: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "completed", "failed"],
      default: "active",
    },
    metadata: {
      type: Object,
      default: {},
    },
  },
  { timestamps: true }
);

const JourneyEnrollment = mongoose.model(
  "JourneyEnrollment",
  journeyEnrollmentSchema
);
export default JourneyEnrollment;