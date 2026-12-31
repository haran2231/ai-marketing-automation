import Cart from "../models/Cart.js";
import Order from "../models/Order.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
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

    // 1. Validate cart items & stock before placing order
    for (const item of cart.items) {
      if (!item.product) {
        res.status(400);
        throw new Error("A product in your cart is no longer available");
      }
      if ((item.product.stock ?? 0) < item.quantity) {
        res.status(400);
        throw new Error(
          item.product.stock > 0
            ? `Only ${item.product.stock} left for "${item.product.name}". Please reduce quantity.`
            : `"${item.product.name}" is currently out of stock.`,
        );
      }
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

    // 2. Atomically decrement stock (prevents race-condition overselling)
    const decremented = [];
    for (const item of orderItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true },
      );

      if (!updated) {
        // Roll back any items already decremented in this order
        for (const prev of decremented) {
          await Product.findByIdAndUpdate(prev.product, {
            $inc: { stock: prev.quantity },
          });
        }
        res.status(400);
        throw new Error(
          `"${item.name}" does not have enough stock left. Please update your cart.`,
        );
      }

      decremented.push({ product: item.product, quantity: item.quantity });
    }

    // 3. Create the order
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
    sendOrderStatusEmail(
      req.user.email,
      req.user.name,
      order,
      "return_requested",
    );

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
    sendOrderStatusEmail(
      req.user.email,
      req.user.name,
      order,
      "return_dispatched",
    );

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

    const previousStatus = order.status;
    order.status = status;

    if (status === "dispatched") {
      order.dispatchDetails = {
        courierName: courierName || order.dispatchDetails.courierName,
        trackingNumber: trackingNumber || order.dispatchDetails.trackingNumber,
        receiptUrl: receiptUrl || order.dispatchDetails.receiptUrl,
        dispatchedAt: new Date(),
      };
    }

    if (status === "return_received" && previousStatus !== "return_received") {
      order.returnDetails = {
        ...order.returnDetails,
        receivedAt: new Date(),
      };

      // Restore stock automatically when returned parcel is received
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: item.quantity },
        });
      }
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
    sendOrderStatusEmail(
      orderOwner?.email,
      orderOwner?.name,
      order,
      order.status,
    );

    res.json(order);
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/admin/all?status=&date=&month=&year=&startDate=&endDate=
export const getAllOrders = async (req, res, next) => {
  try {
    const { status, date, month, year, startDate, endDate } = req.query;
    const filter = {};

    if (status && status !== "all") {
      filter.status = status;
    }

    // Date filters on createdAt
    if (date) {
      const start = new Date(`${date}T00:00:00.000Z`);
      const end = new Date(`${date}T23:59:59.999Z`);
      filter.createdAt = { $gte: start, $lte: end };
    } else if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate)
        filter.createdAt.$gte = new Date(`${startDate}T00:00:00.000Z`);
      if (endDate) filter.createdAt.$lte = new Date(`${endDate}T23:59:59.999Z`);
    } else if (month && year) {
      const y = Number(year);
      const m = Number(month); // 1-12
      const start = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0));
      const end = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));
      filter.createdAt = { $gte: start, $lte: end };
    } else if (year) {
      const y = Number(year);
      const start = new Date(Date.UTC(y, 0, 1, 0, 0, 0));
      const end = new Date(Date.UTC(y, 11, 31, 23, 59, 59, 999));
      filter.createdAt = { $gte: start, $lte: end };
    }

    const orders = await Order.find(filter)
      .populate("user", "name email mobile")
      .sort({ createdAt: -1 });

    // Turnover calculations (exclude cancelled orders from gross turnover)
    let totalTurnover = 0;
    let totalRefunded = 0;
    const dailyMap = {};

    orders.forEach((o) => {
      const dayKey = new Date(o.createdAt).toISOString().slice(0, 10);
      if (!dailyMap[dayKey]) {
        dailyMap[dayKey] = {
          date: dayKey,
          orders: 0,
          turnover: 0,
          refunded: 0,
        };
      }
      dailyMap[dayKey].orders += 1;

      if (o.status !== "cancelled") {
        totalTurnover += o.totalAmount || 0;
        dailyMap[dayKey].turnover += o.totalAmount || 0;
      }

      if (o.status === "refunded") {
        const refAmt = o.refundDetails?.amount || o.totalAmount || 0;
        totalRefunded += refAmt;
        dailyMap[dayKey].refunded += refAmt;
      }
    });

    const dailyTurnover = Object.values(dailyMap).sort((a, b) =>
      b.date.localeCompare(a.date),
    );

    res.json({
      orders,
      summary: {
        totalOrders: orders.length,
        totalTurnover,
        totalRefunded,
        netTurnover: totalTurnover - totalRefunded,
        dailyTurnover,
      },
    });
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

    // Restore stock when customer cancels a placed order
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity },
      });
    }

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

// PUT /api/orders/:id/refund  (Admin issues dummy refund after return_received or cancelled)
export const processRefund = async (req, res, next) => {
  try {
    const { amount, referenceId, note } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    if (!["return_received", "cancelled"].includes(order.status)) {
      res.status(400);
      throw new Error(
        "Refund can only be processed after return is received or order is cancelled",
      );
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
      note:
        note?.trim() ||
        "Refund initiated. Amount will be credited to your original payment method within 24–48 hours.",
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
    sendOrderStatusEmail(
      orderOwner?.email,
      orderOwner?.name,
      order,
      order.status,
    );

    res.json({ message: "Refund processed successfully", order });
  } catch (err) {
    next(err);
  }
};