import EmailDraft from "../models/EmailDraft.js";
import User from "../models/User.js";
import Cart from "../models/Cart.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { generateEmailCopy } from "../services/claudeService.js";
import { sendEmail } from "../services/emailService.js";

export const createDraft = async (req, res) => {
  try {
    const { userId, emailType } = req.body;

    if (!userId || !["welcome", "cart_reminder", "thank_you"].includes(emailType)) {
      return res.status(400).json({
        message: "Provide valid userId and emailType (welcome, cart_reminder, thank_you).",
      });
    }

    const user = await User.findById(userId).select("name email");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    let products = [];
    let sourceOrderId = null;

    if (emailType === "cart_reminder") {
      const cart = await Cart.findOne({ user: user._id }).populate(
        "items.product",
        "name price imageUrl"
      );
      products = (cart?.items || [])
        .map((item) => item.product)
        .filter(Boolean)
        .map((p) => ({
          productId: p._id,
          name: p.name,
          price: p.price,
          imageUrl: p.imageUrl || "",
        }));

      if (products.length === 0) {
        return res.status(400).json({ message: "User cart is empty; cannot generate cart reminder." });
      }
    } else if (emailType === "thank_you") {
      const latestOrder = await Order.findOne({ user: user._id })
        .sort({ createdAt: -1 })
        .populate("items.product", "name price imageUrl");

      if (!latestOrder) {
        return res.status(400).json({ message: "No order found for this user." });
      }

      sourceOrderId = latestOrder._id;
      products = (latestOrder.items || [])
        .map((item) => {
          const p = item.product;
          if (!p) return null;
          return {
            productId: p._id,
            name: p.name,
            price: p.price,
            imageUrl: p.imageUrl || "",
          };
        })
        .filter(Boolean);
    } else if (emailType === "welcome") {
      const featured = await Product.find()
        .sort({ createdAt: -1 })
        .limit(2)
        .select("name price imageUrl");

      products = featured.map((p) => ({
        productId: p._id,
        name: p.name,
        price: p.price,
        imageUrl: p.imageUrl || "",
      }));
    }

    const copy = await generateEmailCopy({
      emailType,
      userName: user.name || "there",
      products,
    });

    const draft = await EmailDraft.create({
      user: user._id,
      toEmail: user.email,
      emailType,
      products,
      subject: copy.subject,
      headline: copy.headline,
      body: copy.body,
      ctaText: copy.ctaText,
      status: "pending_approval",
      sourceOrderId,
    });

    return res.status(201).json(draft);
  } catch (err) {
    console.error("[Draft] Generation error:", err.message);
    return res.status(500).json({ message: err.message });
  }
};

export const listDrafts = async (req, res) => {
  try {
    const drafts = await EmailDraft.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });
    return res.json(drafts);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const approveDraft = async (req, res) => {
  try {
    const draft = await EmailDraft.findByIdAndUpdate(
      req.params.id,
      { status: "approved" },
      { new: true }
    );
    if (!draft) return res.status(404).json({ message: "Draft not found" });
    return res.json(draft);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const rejectDraft = async (req, res) => {
  try {
    const draft = await EmailDraft.findByIdAndUpdate(
      req.params.id,
      { status: "rejected" },
      { new: true }
    );
    if (!draft) return res.status(404).json({ message: "Draft not found" });
    return res.json(draft);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const sendDraft = async (req, res) => {
  try {
    const draft = await EmailDraft.findById(req.params.id);
    if (!draft) {
      return res.status(404).json({ message: "Draft not found" });
    }
    if (draft.status !== "approved") {
      return res
        .status(400)
        .json({ message: "Only approved drafts can be sent." });
    }

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #0f766e; margin-top: 0;">${draft.headline}</h2>
        <p style="color: #374151; line-height: 1.6; white-space: pre-line;">${draft.body}</p>
        <div style="margin-top: 24px;">
          <a href="${process.env.CLIENT_URL || "http://localhost:5173"}" style="display: inline-block; background: #0f766e; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: 600;">
            ${draft.ctaText}
          </a>
        </div>
      </div>
    `;

    await sendEmail({
      to: draft.toEmail,
      subject: draft.subject,
      html,
    });

    draft.status = "sent";
    await draft.save();

    return res.json(draft);
  } catch (err) {
    console.error("[Draft] Send error:", err.message);
    return res.status(500).json({ message: err.message });
  }
};