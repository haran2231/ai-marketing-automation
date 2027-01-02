import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    eventType: {
      type: String,
      required: true,
      enum: [
        "product_viewed",
        "added_to_cart",
        "removed_from_cart",
        "order_placed",
        "order_packed",
        "order_dispatched",
        "order_delivered",
        "order_cancelled",
        "return_requested",
        "return_dispatched",
        "return_received",
        "user_registered",
      ],
    },
    // Flexible payload: { productId, productName, ageGroup, category, price, orderId, totalAmount, ... }
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

// Fast lookups for journey triggers & admin audience filters
eventSchema.index({ user: 1, eventType: 1, createdAt: -1 });
eventSchema.index({ eventType: 1, createdAt: -1 });
eventSchema.index({ "metadata.ageGroup": 1, "metadata.category": 1 });

export default mongoose.model("Event", eventSchema);