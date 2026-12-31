import Cart from "../models/Cart.js";
import Order from "../models/Order.js";
import User from "../models/User.js";
import { trackEvent } from "../services/eventService.js";
import { sendOrderStatusEmail } from "../services/emailService.js";

// POST /api/orders  (Test checkout)
export const placeOrder = async (req, res, next) => {
  try {
    const { fullName, phone, addressLine, city, pincode } = req.body;
    if (!fullName || !phone || !addressLine || !city || !pincode) {
      res.status(400);
      throw new Error("Please fill in all shipping address fields");
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate(
      "items.product",
    );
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
      0,
    );

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      totalAmount,
      shippingAddress: { fullName, phone, addressLine, city, pincode },
      paymentMethod: "TEST_CHECKOUT",
      status: "placed",
    });

    trackEvent({
      userId: req.user._id,
      eventType: "order_placed",
      metadata: {
        orderId: order._id,
        totalAmount: order.totalAmount,
        itemCount: order.items.length,
      },
    });
    sendOrderStatusEmail(req.user.email, req.user.name, order, "placed");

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
    const orders = await Order.find({ user: req.user._id }).sort({
      createdAt: -1,
    });
    res.json(orders);
  } catch (err) {
    next(err);
  }
};

// POST /api/orders/:id/return  (Customer requests return)
export const requestReturn = async (req, res, next) => {
  try {
    const { reason } = req.body;
    if (!reason) {
      res.status(400);
      throw new Error("Please provide a return reason");
    }

    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    if (order.status !== "delivered") {
      res.status(400);
      throw new Error("Return can only be requested after delivery");
    }

    order.status = "return_requested";
    order.returnDetails = {
      ...order.returnDetails,
      reason,
      requestedAt: new Date(),
    };
    await order.save();

    trackEvent({
      userId: req.user._id,
      eventType: "return_requested",
      metadata: { orderId: order._id, reason },
    });
    sendOrderStatusEmail(req.user.email, req.user.name, order, "return_requested");

    res.json(order);
  } catch (err) {
    next(err);
  }
};

// PUT /api/orders/:id/return-receipt  (Customer updates courier receipt)
export const submitReturnReceipt = async (req, res, next) => {
  try {
    const { courierName, trackingNumber, receiptUrl } = req.body;
    if (!courierName || !trackingNumber) {
      res.status(400);
      throw new Error("Courier name and tracking number are required");
    }

    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    if (order.status !== "return_requested") {
      res.status(400);
      throw new Error("Please request a return first");
    }

    order.status = "return_dispatched";
    order.returnDetails = {
      ...order.returnDetails,
      courierName,
      trackingNumber,
      receiptUrl: receiptUrl || "",
      dispatchedAt: new Date(),
    };
    await order.save();

    trackEvent({
      userId: req.user._id,
      eventType: "return_dispatched",
      metadata: {
        orderId: order._id,
        courierName,
        trackingNumber,
      },
    });
    sendOrderStatusEmail(req.user.email, req.user.name, order, "return_dispatched");

    res.json(order);
  } catch (err) {
    next(err);
  }
};

// PUT /api/orders/:id/status  (Admin updates dispatch/delivery/return_received)
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { status, courierName, trackingNumber, receiptUrl } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    order.status = status;

    if (status === "dispatched") {
      order.dispatchDetails = {
        courierName: courierName || order.dispatchDetails.courierName,
        trackingNumber: trackingNumber || order.dispatchDetails.trackingNumber,
        receiptUrl: receiptUrl || order.dispatchDetails.receiptUrl,
        dispatchedAt: new Date(),
      };
    }

    if (status === "return_received") {
      order.returnDetails = {
        ...order.returnDetails,
        receivedAt: new Date(),
      };
    }

    await order.save();

    const statusEventMap = {
      packed: "order_packed",
      dispatched: "order_dispatched",
      delivered: "order_delivered",
      return_received: "return_received",
    };
    if (statusEventMap[status]) {
      trackEvent({
        userId: order.user,
        eventType: statusEventMap[status],
        metadata: {
          orderId: order._id,
          courierName: order.dispatchDetails?.courierName || "",
          trackingNumber: order.dispatchDetails?.trackingNumber || "",
        },
      });
    }

    const orderOwner = await User.findById(order.user).select("name email");
    sendOrderStatusEmail(orderOwner?.email, orderOwner?.name, order, order.status);

    res.json(order);
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/admin/all  (Admin view all orders)
export const getAllOrders = async (req, res, next) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email mobile")
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    next(err);
  }
};

// PUT /api/orders/:id/cancel  (Customer cancels only before "packed")
export const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    if (order.status !== "placed") {
      res.status(400);
      throw new Error(
        "Order cannot be cancelled once it is packed or dispatched",
      );
    }

    order.status = "cancelled";
    await order.save();

    trackEvent({
      userId: req.user._id,
      eventType: "order_cancelled",
      metadata: { orderId: order._id, totalAmount: order.totalAmount },
    });
    sendOrderStatusEmail(req.user.email, req.user.name, order, "cancelled");

    res.json({ message: "Order cancelled successfully", order });
  } catch (err) {
    next(err);
  }
};

// PUT /api/orders/:id/refund  (Admin issues dummy refund after return_received)
export const processRefund = async (req, res, next) => {
  try {
    const { amount, referenceId, note } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    if (order.status !== "return_received") {
      res.status(400);
      throw new Error("Refund can only be processed after return is received");
    }

    const refundAmount =
      amount !== undefined && Number(amount) > 0
        ? Number(amount)
        : order.totalAmount;

    const dummyRef =
      referenceId?.trim() || `REF-${Date.now().toString().slice(-8)}`;

    order.status = "refunded";
    order.refundDetails = {
      amount: refundAmount,
      referenceId: dummyRef,
      note: note?.trim() || "Dummy refund processed by admin",
      refundedAt: new Date(),
    };

    await order.save();

    trackEvent({
      userId: order.user,
      eventType: "order_refunded",
      metadata: {
        orderId: order._id,
        amount: refundAmount,
        referenceId: dummyRef,
      },
    });

    const orderOwner = await User.findById(order.user).select("name email");
    sendOrderStatusEmail(orderOwner?.email, orderOwner?.name, order, order.status);

    res.json({ message: "Refund processed successfully", order });
  } catch (err) {
    next(err);
  }
};