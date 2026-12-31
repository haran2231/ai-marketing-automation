import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    imageUrl: { type: String, required: true },
    size: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: [orderItemSchema],
    totalAmount: { type: Number, required: true, min: 0 },
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      addressLine: { type: String, required: true },
      city: { type: String, required: true },
      pincode: { type: String, required: true },
    },
    paymentMethod: { type: String, default: "TEST_CHECKOUT" },
    status: {
      type: String,
      // Inside status enum:
      enum: [
        "placed",
        "packed",
        "dispatched",
        "delivered",
        "return_requested",
        "return_dispatched",
        "return_received",
        "refunded",
        "cancelled",
      ],
      default: "placed",
    },
    dispatchDetails: {
      courierName: { type: String, default: "" },
      trackingNumber: { type: String, default: "" },
      receiptUrl: { type: String, default: "" },
      dispatchedAt: { type: Date, default: null },
    },
    returnDetails: {
      reason: { type: String, default: "" },
      courierName: { type: String, default: "" },
      trackingNumber: { type: String, default: "" },
      receiptUrl: { type: String, default: "" },
      requestedAt: { type: Date, default: null },
      dispatchedAt: { type: Date, default: null },
      receivedAt: { type: Date, default: null },
    },
    // Add this field to orderSchema:
    refundDetails: {
      amount: { type: Number, default: 0 },
      referenceId: { type: String, default: "" },
      note: { type: String, default: "" },
      refundedAt: { type: Date },
    },
  },
  { timestamps: true },
);

export default mongoose.model("Order", orderSchema);
