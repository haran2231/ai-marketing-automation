import mongoose from "mongoose";

const BADGE_LABELS = {
  limited_stock: { text: "Limited Stock", cls: "bg-red-600 text-white" },
  festival_arrival: { text: "Festival Arrival", cls: "bg-purple-600 text-white" },
  new_arrival: { text: "New Arrival", cls: "bg-teal-600 text-white" },
  bestseller: { text: "Bestseller", cls: "bg-amber-500 text-white" },
  trending: { text: "Trending", cls: "bg-blue-600 text-white" },
};

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    ageGroup: {
      type: String,
      required: true,
      enum: ["0-2 yrs", "3-5 yrs", "6-8 yrs", "9-12 yrs"],
    },
    category: {
      type: String,
      required: true,
      enum: ["Party Wear", "Casual", "Ethnic", "Festive", "Sleepwear"],
    },
    gender: {
      type: String,
      enum: ["Girls", "Boys", "Unisex"],
      default: "Unisex",
    },
    imageUrl: { type: String, required: true },
    stock: { type: Number, required: true, default: 10, min: 0 },
    stock: {
      type: Number,
      default: 10,
      min: 0,
    },
    badge: {
      type: String,
      enum: [
        "",
        "limited_stock",
        "festival_arrival",
        "new_arrival",
        "bestseller",
        "trending",
      ],
      default: "",
    },
  },
  { timestamps: true },
);

// Index for fast category & age filtering
productSchema.index({ ageGroup: 1, category: 1 });

export default mongoose.model("Product", productSchema);
