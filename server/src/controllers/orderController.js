import Cart from "../models/Cart.js";
import Order from "../models/Order.js";

// POST /api/orders  (Test checkout)
export const placeOrder = async (req, res, next) => {
  try {
    const { fullName, phone, addressLine, city, pincode } = req.body;
    if (!fullName || !phone || !addressLine || !city || !pincode) {
      res.status(400);
      throw new Error("Please fill in all shipping address fields");
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate("items.product");
    if (!cart || cart.items.length === 0) {
      res.status(400);
      throw new Error("Your cart is empty");
    }

    const orderItems = cart.items.map((item) => ({
      product: item.product._id,
      name: item.product.name,
      price: item.product.price,
      imageUrl: item.product.imageUrl,
      size: item.size,
      quantity: item.quantity,
    }));

    const totalAmount = orderItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      totalAmount,
      shippingAddress: { fullName, phone, addressLine, city, pincode },
      paymentMethod: "TEST_CHECKOUT",
      status: "placed",
    });

    // Clear cart after successful order
    cart.items = [];
    await cart.save();

    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/my
export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    next(err);
  }
};