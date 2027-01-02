import mongoose from "mongoose";

const stepSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["wait", "send_email"],
      required: true,
    },
    // For "wait" step (legacy minutes support + demo seconds/mins mode)
    delayMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    delayValue: {
      type: Number,
      default: 0,
      min: 0,
    },
    delayUnit: {
      type: String,
      enum: ["seconds", "minutes", "hours", "days"],
      default: "minutes",
    },
    // For "send_email" step
    subject: {
      type: String,
      default: "",
      trim: true,
    },
    body: {
      type: String,
      default: "",
    },
  },
  { _id: false },
);

const journeySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    triggerEvent: {
      type: String,
      required: true,
      enum: [
        "user_registered",
        "product_viewed",
        "added_to_cart",
        "cart_abandoned",
        "order_placed",
        "order_delivered",
        "return_requested",
        "order_cancelled",
      ],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    steps: {
      type: [stepSchema],
      default: [],
    },
    enrolledCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

const Journey = mongoose.model("Journey", journeySchema);
export default Journey;