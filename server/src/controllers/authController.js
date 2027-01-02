import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Otp from "../models/Otp.js";
import { sendOtpEmail } from "../services/emailService.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import Event from "../models/Event.js";
import Cart from "../models/Cart.js";
import { sendBirthdayWishEmail } from "../services/emailService.js";
import { trackEvent } from "../services/eventService.js";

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

    trackEvent({
      userId: user._id,
      eventType: "user_registered",
      metadata: {
        name: user.name,
        email: user.email,
      },
    });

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
// GET /api/auth/customers/audience?segment=...&month=...&day=...&city=...&ageGroup=...
export const getAudienceCustomers = async (req, res, next) => {
  try {
    const {
      segment = "all",
      month,
      day,
      city,
      ageGroup,
    } = req.query;

    let customers = [];

    if (segment === "abandoned_cart") {
      const carts = await Cart.find({ "items.0": { $exists: true } })
        .populate("user", "name email mobile whatsappNumber address dob role isVerified createdAt")
        .populate("items.product", "name price ageGroup category imageUrl")
        .sort({ updatedAt: -1 });

      customers = carts
        .filter((c) => c.user && c.user.role !== "admin")
        .map((c) => ({
          ...c.user.toObject(),
          cartItemCount: c.items.reduce((sum, i) => sum + i.quantity, 0),
          cartValue: c.items.reduce(
            (sum, i) => sum + (i.product?.price || 0) * i.quantity,
            0
          ),
        }));
    } else if (segment === "not_purchased") {
      const orderedIds = await Order.distinct("user");
      customers = await User.find({
        role: "customer",
        _id: { $nin: orderedIds },
      })
        .select("-password")
        .sort({ createdAt: -1 });
    } else if (segment === "buyers") {
      const buyerIds = await Order.distinct("user", {
        status: { $ne: "cancelled" },
      });
      customers = await User.find({
        role: "customer",
        _id: { $in: buyerIds },
      })
        .select("-password")
        .sort({ createdAt: -1 });
    } else if (
      ["cancelled", "return_requested", "return_dispatched", "refunded"].includes(segment)
    ) {
      const ids = await Order.distinct("user", { status: segment });
      customers = await User.find({
        role: "customer",
        _id: { $in: ids },
      })
        .select("-password")
        .sort({ createdAt: -1 });
    } else if (segment === "birthday_today") {
      const today = new Date();
      const m = today.getMonth() + 1;
      const d = today.getDate();
      customers = await User.find({
        role: "customer",
        dob: { $ne: null },
        $expr: {
          $and: [
            { $eq: [{ $month: "$dob" }, m] },
            { $eq: [{ $dayOfMonth: "$dob" }, d] },
          ],
        },
      }).select("-password");
    } else if (segment === "birthday_month") {
      const m = Number(month) || new Date().getMonth() + 1;
      const exprConditions = [{ $eq: [{ $month: "$dob" }, m] }];
      if (day) exprConditions.push({ $eq: [{ $dayOfMonth: "$dob" }, Number(day)] });

      customers = await User.find({
        role: "customer",
        dob: { $ne: null },
        $expr: { $and: exprConditions },
      }).select("-password");
    } else {
      customers = await User.find({ role: "customer" })
        .select("-password")
        .sort({ createdAt: -1 });
    }

    // Optional City filter (in-memory so it works cleanly across all segments)
    if (city && city.trim()) {
      const q = city.trim().toLowerCase();
      customers = customers.filter((c) =>
        (c.address?.city || "").toLowerCase().includes(q)
      );
    }

    // Optional Age Group interest filter (from tracked Events)
    if (ageGroup && ageGroup.trim()) {
      const matchingIds = await Event.distinct("user", {
        "metadata.ageGroup": ageGroup.trim(),
      });
      const idSet = new Set(matchingIds.map((id) => id.toString()));
      customers = customers.filter((c) => idSet.has(c._id.toString()));
    }

    res.json({ segment, count: customers.length, customers });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/customers/:id/birthday-wish  (Admin sends birthday email)
export const sendBirthdayWish = async (req, res, next) => {
  try {
    const customer = await User.findById(req.params.id).select("name email");
    if (!customer) {
      res.status(404);
      throw new Error("Customer not found");
    }
    await sendBirthdayWishEmail(customer.email, customer.name);
    res.json({ message: `Birthday wish sent to ${customer.email}` });
  } catch (err) {
    next(err);
  }
};
