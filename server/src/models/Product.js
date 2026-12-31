import mongoose from "mongoose";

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
  },
  { timestamps: true }
);

// Index for fast category & age filtering
productSchema.index({ ageGroup: 1, category: 1 });

export default mongoose.model("Product", productSchema);