import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Otp from "../models/Otp.js";
import { sendOtpEmail } from "../services/emailService.js";

const generateToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "7d" });

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  mobile: user.mobile,
  dob: user.dob,
  whatsappNumber: user.whatsappNumber,
  address: user.address,
  role: user.role,
  isVerified: user.isVerified,
});

// POST /api/auth/send-otp
export const sendOtp = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400);
      throw new Error("Email is required");
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      res.status(409);
      throw new Error("Email is already registered");
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    await Otp.deleteMany({ email: email.toLowerCase() });
    await Otp.create({ email: email.toLowerCase(), otp });

    await sendOtpEmail(email, otp);

    res.json({ message: "OTP sent to your email" });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/register
export const register = async (req, res, next) => {
  try {
    const { name, email, password, mobile, dob, whatsappNumber, otp } = req.body;
    if (!name || !email || !password || !mobile || !dob || !whatsappNumber || !otp) {
      res.status(400);
      throw new Error("All fields including OTP are required");
    }

    const normalizedEmail = email.toLowerCase();
    const record = await Otp.findOne({ email: normalizedEmail, otp });
    if (!record) {
      res.status(400);
      throw new Error("Invalid or expired OTP");
    }

    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      res.status(409);
      throw new Error("Email already registered");
    }

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      mobile,
      dob,
      whatsappNumber,
      isVerified: true,
      role: "customer",
    });

    await Otp.deleteMany({ email: normalizedEmail });

    res.status(201).json({
      token: generateToken(user._id, user.role),
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400);
      throw new Error("Please provide email and password");
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
    if (!user || !(await user.matchPassword(password))) {
      res.status(401);
      throw new Error("Invalid email or password");
    }

    res.json({
      token: generateToken(user._id, user.role),
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
export const getMe = async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
};

// PUT /api/auth/profile
export const updateProfile = async (req, res, next) => {
  try {
    const { name, email, mobile, dob, whatsappNumber, address } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    if (email && email.toLowerCase() !== user.email) {
      const taken = await User.findOne({ email: email.toLowerCase() });
      if (taken) {
        res.status(409);
        throw new Error("Email already in use by another account");
      }
      user.email = email.toLowerCase();
    }

    if (name !== undefined) user.name = name;
    if (mobile !== undefined) user.mobile = mobile;
    if (dob !== undefined) user.dob = dob;
    if (whatsappNumber !== undefined) user.whatsappNumber = whatsappNumber;
    if (address) {
      user.address = {
        addressLine: address.addressLine ?? user.address?.addressLine ?? "",
        city: address.city ?? user.address?.city ?? "",
        pincode: address.pincode ?? user.address?.pincode ?? "",
      };
    }

    await user.save();
    res.json({ user: sanitizeUser(user), message: "Profile updated successfully" });
  } catch (err) {
    next(err);
  }
};