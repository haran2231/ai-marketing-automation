import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Otp from "../models/Otp.js";
import { sendOtpEmail } from "../services/emailService.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import Event from "../models/Event.js";
import Cart from "../models/Cart.js";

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
    const { name, email, password, mobile, dob, whatsappNumber, otp } =
      req.body;
    if (
      !name ||
      !email ||
      !password ||
      !mobile ||
      !dob ||
      !whatsappNumber ||
      !otp
    ) {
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

    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password",
    );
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
    res.json({
      user: sanitizeUser(user),
      message: "Profile updated successfully",
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/customers  (Admin only)
export const getCustomers = async (req, res, next) => {
  try {
    const customers = await User.find({ role: "customer" })
      .select("-password")
      .sort({ createdAt: -1 });
    res.json({ count: customers.length, customers });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/admin/stats  (Admin only)
export const getAdminStats = async (req, res, next) => {
  try {
    const [totalProducts, totalCustomers, totalOrders, totalEvents] =
      await Promise.all([
        Product.countDocuments(),
        User.countDocuments({ role: "customer" }),
        Order.countDocuments(),
        Event.countDocuments(),
      ]);

    res.json({ totalProducts, totalCustomers, totalOrders, totalEvents });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/customers/:id/timeline  (Admin views one customer's profile + activity timeline)
export const getCustomerTimeline = async (req, res, next) => {
  try {
    const customer = await User.findById(req.params.id).select("-password");
    if (!customer) {
      res.status(404);
      throw new Error("Customer not found");
    }

    const [events, orders, cart] = await Promise.all([
      Event.find({ user: customer._id }).sort({ createdAt: -1 }).limit(100),
      Order.find({ user: customer._id }).sort({ createdAt: -1 }),
      Cart.findOne({ user: customer._id }).populate(
        "items.product",
        "name price imageUrl ageGroup category",
      ),
    ]);

    res.json({
      customer,
      events,
      orders,
      cartItems: cart?.items || [],
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/customers/audience?segment=abandoned_cart  (Admin audience filter)
export const getAudienceCustomers = async (req, res, next) => {
  try {
    const { segment = "all" } = req.query;

    // 1. Abandoned cart: users who currently have items in their Cart
    if (segment === "abandoned_cart") {
      const carts = await Cart.find({ "items.0": { $exists: true } })
        .populate(
          "user",
          "name email mobile whatsappNumber address isVerified createdAt",
        )
        .populate("items.product", "name price ageGroup category imageUrl")
        .sort({ updatedAt: -1 });

      const audience = carts
        .filter((c) => c.user && c.user.role !== "admin")
        .map((c) => ({
          ...c.user.toObject(),
          cartItemCount: c.items.reduce((sum, i) => sum + i.quantity, 0),
          cartValue: c.items.reduce(
            (sum, i) => sum + (i.product?.price || 0) * i.quantity,
            0,
          ),
          cartUpdatedAt: c.updatedAt,
          cartProducts: c.items.map((i) => i.product?.name).filter(Boolean),
        }));

      return res.json({ segment, count: audience.length, customers: audience });
    }

    // 2. Buyers: customers who have placed at least one order
    if (segment === "buyers") {
      const buyerIds = await Order.distinct("user");
      const customers = await User.find({
        _id: { $in: buyerIds },
        role: "customer",
      })
        .select("-password")
        .sort({ createdAt: -1 });

      return res.json({ segment, count: customers.length, customers });
    }

    // 3. Default: all customers
    const customers = await User.find({ role: "customer" })
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({ segment: "all", count: customers.length, customers });
  } catch (err) {
    next(err);
  }
};
