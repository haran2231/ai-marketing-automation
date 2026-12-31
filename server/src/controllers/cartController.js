import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import Journey from "../models/Journey.js";
import JourneyEnrollment from "../models/JourneyEnrollment.js";
import { trackEvent } from "../services/eventService.js";

// GET /api/cart
export const getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id }).populate(
      "items.product",
    );
    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }
    res.json(cart);
  } catch (err) {
    next(err);
  }
};

// POST /api/cart  { productId, size, quantity }
export const addToCart = async (req, res, next) => {
  try {
    const { productId, size, quantity = 1 } = req.body;
    const product = await Product.findById(productId);
    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    const itemSize = size || product.ageGroup;
    const existingIndex = cart.items.findIndex(
      (i) => i.product.toString() === productId && i.size === itemSize,
    );

    if (existingIndex > -1) {
      cart.items[existingIndex].quantity += Number(quantity);
    } else {
      cart.items.push({
        product: productId,
        size: itemSize,
        quantity: Number(quantity),
      });
    }

    await cart.save();
    await cart.populate("items.product");
    trackEvent({
      userId: req.user._id,
      eventType: "added_to_cart",
      metadata: {
        productId: product._id,
        productName: product.name,
        ageGroup: product.ageGroup,
        category: product.category,
        price: product.price,
        size: itemSize,
        quantity: Number(quantity),
      },
    });
    res.status(200).json(cart);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/cart/:productId
export const removeFromCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.json({ items: [] });

    cart.items = cart.items.filter(
      (i) => i.product.toString() !== req.params.productId,
    );
    await cart.save();

    trackEvent({
      userId: req.user._id,
      eventType: "removed_from_cart",
      metadata: { productId: req.params.productId },
    });

    // If the cart is now empty, exit active cart-triggered journeys and decrement count
    if (cart.items.length === 0) {
      const activeEnrollments = await JourneyEnrollment.find({
        user: req.user._id,
        status: "active",
        triggerEvent: { $in: ["added_to_cart", "cart_abandoned"] },
      });

      if (activeEnrollments.length > 0) {
        await JourneyEnrollment.updateMany(
          { _id: { $in: activeEnrollments.map((e) => e._id) } },
          { $set: { status: "completed" } },
        );

        const journeyIds = [
          ...new Set(activeEnrollments.map((e) => e.journey.toString())),
        ];
        await Journey.updateMany(
          { _id: { $in: journeyIds }, enrolledCount: { $gt: 0 } },
          { $inc: { enrolledCount: -1 } },
        );
      }
    }

    await cart.populate("items.product");
    res.json(cart);
  } catch (err) {
    next(err);
  }
};