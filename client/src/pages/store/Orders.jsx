import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";

const STEPS = ["placed", "packed", "dispatched", "delivered"];

const STATUS_BADGE = {
  placed: "bg-slate-100 text-slate-700",
  packed: "bg-blue-100 text-blue-700",
  dispatched: "bg-indigo-100 text-indigo-700",
  delivered: "bg-emerald-100 text-emerald-700",
  return_requested: "bg-amber-100 text-amber-800",
  return_dispatched: "bg-purple-100 text-purple-800",
  return_received: "bg-teal-100 text-teal-800",
  refunded: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-red-100 text-red-700",
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeReturnId, setActiveReturnId] = useState(null);
  const [reason, setReason] = useState("Size issue");
  const [receiptForm, setReceiptForm] = useState({
    courierName: "",
    trackingNumber: "",
    receiptUrl: "",
  });

  const loadOrders = () => {
    setLoading(true);
    api
      .get("/orders/my")
      .then((res) => setOrders(res.data))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };

  const handleCancelOrder = async (orderId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this order?",
    );
    if (!confirmed) return;

    try {
      await api.put(`/orders/${orderId}/cancel`);
      loadOrders();
    } catch (err) {
      alert(err.response?.data?.message || "Could not cancel order");
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleRequestReturn = async (orderId) => {
    await api.post(`/orders/${orderId}/return`, { reason });
    setActiveReturnId(null);
    loadOrders();
  };

  const handleSubmitReceipt = async (e, orderId) => {
    e.preventDefault();
    await api.put(`/orders/${orderId}/return-receipt`, receiptForm);
    setReceiptForm({ courierName: "", trackingNumber: "", receiptUrl: "" });
    loadOrders();
  };

  if (loading)
    return <p className="p-8 text-slate-500">Loading your orders...</p>;

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-slate-900">
            My Orders & Tracking
          </h1>
          <Link to="/" className="text-sm text-teal-600 hover:underline">
            ← Back to Shop
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <p className="text-slate-600">You haven't placed any orders yet.</p>
            <Link
              to="/"
              className="inline-block mt-4 px-5 py-2.5 bg-teal-600 text-white rounded-lg text-sm font-medium"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const stepIdx = STEPS.indexOf(order.status);

              return (
                <div
                  key={order._id}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm"
                >
                  {/* Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div>
                      <p className="text-xs text-slate-500">Order ID</p>
                      <p className="font-mono text-sm font-semibold text-slate-800">
                        {order._id}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                          STATUS_BADGE[order.status] ||
                          "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {order.status.replace("_", " ")}
                      </span>
                      <span className="font-bold text-slate-900">
                        ₹{order.totalAmount}
                      </span>
                    </div>
                  </div>

                  {/* Tracking Stepper (for forward delivery) */}
                  {stepIdx !== -1 && (
                    <div className="grid grid-cols-4 gap-2 my-5">
                      {STEPS.map((step, i) => (
                        <div key={step} className="text-center">
                          <div
                            className={`h-2 rounded-full mb-1.5 ${
                              i <= stepIdx ? "bg-teal-600" : "bg-slate-200"
                            }`}
                          />
                          <span className="text-xs capitalize text-slate-600 font-medium">
                            {step}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Courier Dispatch Info */}
                  {order.dispatchDetails?.trackingNumber && (
                    <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 text-xs text-indigo-900 mb-4">
                      <strong>
                        Dispatched via {order.dispatchDetails.courierName}
                      </strong>{" "}
                      · Tracking ID:{" "}
                      <span className="font-mono">
                        {order.dispatchDetails.trackingNumber}
                      </span>
                    </div>
                  )}

                  {/* Items */}
                  <div className="space-y-2">
                    {order.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 text-sm"
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-12 h-14 object-cover rounded-md bg-slate-100"
                        />
                        <div className="flex-1">
                          <p className="font-medium text-slate-900">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            Size: {item.size} · Qty: {item.quantity}
                          </p>
                        </div>
                        <span className="font-semibold text-slate-800">
                          ₹{item.price * item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>

                  {order.status === "placed" && (
                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <p className="text-xs text-slate-500">
                        You can cancel before the order is packed.
                      </p>
                      <button
                        onClick={() => handleCancelOrder(order._id)}
                        className="px-4 py-1.5 rounded-lg border border-red-400 text-red-600 text-sm font-medium hover:bg-red-50 transition cursor-pointer"
                      >
                        Cancel Order
                      </button>
                    </div>
                  )}

                  {order.status === "cancelled" && (
                    <div className="mt-4 bg-red-50 border border-red-100 rounded-xl p-3 text-xs text-red-700">
                      <strong>Order cancelled.</strong> Refund will be initiated
                      and credited to your original payment method within{" "}
                      <strong>24–48 hours</strong>.
                    </div>
                  )}

                  {order.status === "refunded" && (
                    <div className="mt-4 bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs text-emerald-800 space-y-1">
                      <p className="font-semibold text-emerald-900">
                        Refund Processed — ₹
                        {order.refundDetails?.amount || order.totalAmount}
                      </p>
                      {order.refundDetails?.referenceId && (
                        <p>Reference ID: {order.refundDetails.referenceId}</p>
                      )}
                      {order.refundDetails?.refundedAt && (
                        <p>
                          Date:{" "}
                          {new Date(
                            order.refundDetails.refundedAt,
                          ).toLocaleDateString()}
                        </p>
                      )}
                      <p>
                        {order.refundDetails?.note ||
                          "It will reflect in your original payment method within 24–48 hours."}
                      </p>
                    </div>
                  )}

                  {/* Return Section */}
                  {order.status === "delivered" && (
                    <div className="mt-5 pt-4 border-t border-slate-100">
                      {activeReturnId === order._id ? (
                        <div className="flex flex-wrap gap-2 items-center">
                          <select
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                          >
                            <option>Size issue</option>
                            <option>Damaged item</option>
                            <option>Wrong product delivered</option>
                            <option>Changed mind</option>
                          </select>
                          <button
                            onClick={() => handleRequestReturn(order._id)}
                            className="px-4 py-1.5 bg-amber-600 text-white rounded-lg text-sm font-medium cursor-pointer"
                          >
                            Confirm Return
                          </button>
                          <button
                            onClick={() => setActiveReturnId(null)}
                            className="px-3 py-1.5 text-sm text-slate-600"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setActiveReturnId(order._id)}
                          className="px-4 py-1.5 rounded-lg border border-amber-500 text-amber-700 text-sm font-medium hover:bg-amber-50 cursor-pointer"
                        >
                          Request Return
                        </button>
                      )}
                    </div>
                  )}

                  {order.status === "return_requested" && (
                    <form
                      onSubmit={(e) => handleSubmitReceipt(e, order._id)}
                      className="mt-5 pt-4 border-t border-slate-100 bg-amber-50/50 rounded-xl p-4 space-y-3"
                    >
                      <p className="text-sm font-semibold text-slate-800">
                        Dispatch Return via Courier & Update Receipt
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          required
                          placeholder="Courier Name (e.g., DTDC)"
                          value={receiptForm.courierName}
                          onChange={(e) =>
                            setReceiptForm({
                              ...receiptForm,
                              courierName: e.target.value,
                            })
                          }
                          className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                        />
                        <input
                          required
                          placeholder="Tracking / AWB Number"
                          value={receiptForm.trackingNumber}
                          onChange={(e) =>
                            setReceiptForm({
                              ...receiptForm,
                              trackingNumber: e.target.value,
                            })
                          }
                          className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                        />
                        <input
                          placeholder="Receipt Photo URL (optional)"
                          value={receiptForm.receiptUrl}
                          onChange={(e) =>
                            setReceiptForm({
                              ...receiptForm,
                              receiptUrl: e.target.value,
                            })
                          }
                          className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-1.5 bg-teal-600 text-white rounded-lg text-sm font-semibold cursor-pointer"
                      >
                        Submit Return Receipt
                      </button>
                    </form>
                  )}

                  {order.status === "return_dispatched" && (
                    <div className="mt-4 bg-purple-50 border border-purple-100 rounded-xl p-3 text-xs text-purple-900">
                      <strong>Return in transit</strong> via{" "}
                      {order.returnDetails.courierName} · AWB:{" "}
                      <span className="font-mono">
                        {order.returnDetails.trackingNumber}
                      </span>{" "}
                      — awaiting shop receipt confirmation.
                    </div>
                  )}

                  {order.status === "return_received" && (
                    <div className="mt-4 bg-teal-50 border border-teal-100 rounded-xl p-3 text-xs text-teal-900">
                      <strong>Return received!</strong> Our team has received
                      your returned parcel. Refund will be processed within{" "}
                      <strong>24–48 hours</strong>.
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}