import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "./models/User.js";

dotenv.config();

const createAdmin = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const email = "admin@gmail.com";
  const existing = await User.findOne({ email });

  if (existing) {
    existing.role = "admin";
    existing.isVerified = true;
    await existing.save();
    console.log(`Updated existing user ${email} to admin.`);
  } else {
    await User.create({
      name: "Store Admin",
      email,
      password: "Admin@123", // hashed automatically by your pre('save') hook
      role: "admin",
      isVerified: true,
    });
    console.log(`Admin user created: ${email} / Admin@123`);
  }

  await mongoose.disconnect();
};

createAdmin().catch((err) => {
  console.error(err);
  process.exit(1);
});