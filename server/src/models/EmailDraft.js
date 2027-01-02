import mongoose from "mongoose";

const emailDraftSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    toEmail: { type: String, required: true },
    emailType: {
      type: String,
      enum: ["welcome", "cart_reminder", "thank_you"],
      required: true,
    },
    products: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: String,
        price: Number,
        imageUrl: String,
      },
    ],
    subject: { type: String, required: true },
    headline: { type: String, required: true },
    body: { type: String, required: true },
    ctaText: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending_approval", "approved", "rejected", "sent", "stale"],
      default: "pending_approval",
    },
    sourceOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model("EmailDraft", emailDraftSchema);