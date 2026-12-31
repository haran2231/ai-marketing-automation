import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";

const STATUS_OPTIONS = [
  "placed",
  "packed",
  "dispatched",
  "delivered",
  "return_requested",
  "return_dispatched",
  "return_received",
  "cancelled",
];

const STATUS_BADGE = {
  placed: "bg-slate-100 text-slate-700",
  packed: "bg-amber-100 text-amber-800",
  dispatched: "bg-blue-100 text-blue-800",
  delivered: "bg-emerald-100 text-emerald-800",
  return_requested: "bg-orange-100 text-orange-800",
  return_dispatched: "bg-purple-100 text-purple-800",
  return_received: "bg-teal-100 text-teal-800",
  cancelled: "bg-red-100 text-red-700",
};

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState({}); // { [orderId]: { status, courierName, trackingNumber, receiptUrl } }
  const [savingId, setSavingId] = useState(null);

  const loadOrders = () => {
    setLoading(true);
    api
      .get("/orders/admin/all")
      .then((res) => {
        const list = res.data || [];
        setOrders(list);
        const draft = {};
        list.forEach((o) => {
          draft[o._id] = {
            status: o.status,
            courierName: o.dispatchDetails?.courierName || "",
            trackingNumber: o.dispatchDetails?.trackingNumber || "",
            receiptUrl: o.dispatchDetails?.receiptUrl || "",
          };
        });
        setEditing(draft);
      })
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };

  const handleRefund = async (order) => {
    const confirmed = window.confirm(
      `Issue dummy refund of ₹${order.totalAmount} for Order #${order._id
        .slice(-6)
        .toUpperCase()}?`,
    );
    if (!confirmed) return;

    setSavingId(order._id);
    try {
      await api.put(`/orders/${order._id}/refund`, {
        amount: order.totalAmount,
        note: "Refund issued to original payment method (test mode)",
      });
      loadOrders();
    } catch (err) {
      alert(err.response?.data?.message || "Could not process refund");
    } finally {
      setSavingId(null);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleField = (orderId, field, value) => {
    setEditing((prev) => ({
      ...prev,
      [orderId]: { ...prev[orderId], [field]: value },
    }));
  };

  const handleUpdate = async (orderId) => {
    setSavingId(orderId);
    try {
      await api.put(`/orders/${orderId}/status`, editing[orderId]);
      loadOrders();
    } catch (err) {
      alert(err.response?.data?.message || "Could not update order");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Orders & Tracking
            </h1>
            <p className="text-sm text-slate-500">
              Manually update order status and dispatch courier details
            </p>
          </div>
          <Link to="/admin" className="text-sm text-teal-600 hover:underline">
            ← Back to Dashboard
          </Link>
        </div>

        {loading ? (
          <p className="text-slate-500">Loading orders...</p>
        ) : orders.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-slate-500">
            No orders yet.
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const form = editing[order._id] || {};
              return (
                <div
                  key={order._id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                    <div>
                      <p className="text-xs text-slate-400">
                        Order #{order._id.slice(-6).toUpperCase()} ·{" "}
                        {new Date(order.createdAt).toLocaleDateString()}
                      </p>
                      <p className="font-semibold text-slate-900">
                        {order.user?.name || "Customer"}{" "}
                        <span className="text-xs font-normal text-slate-500">
                          ({order.user?.email} ·{" "}
                          {order.user?.mobile || "no mobile"})
                        </span>
                      </p>
                      <p className="text-sm text-slate-600 mt-1">
                        {order.items.length} item(s) ·{" "}
                        <strong>₹{order.totalAmount}</strong> · City:{" "}
                        {order.shippingAddress?.city}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                        STATUS_BADGE[order.status] ||
                        "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {order.status.replace("_", " ")}
                    </span>
                  </div>

                  {/* Manual Update Controls */}
                  <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">
                        Status
                      </label>
                      <select
                        value={form.status || order.status}
                        onChange={(e) =>
                          handleField(order._id, "status", e.target.value)
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s.replace("_", " ")}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-500 mb-1">
                        Courier Name
                      </label>
                      <input
                        placeholder="e.g., ST Courier"
                        value={form.courierName || ""}
                        onChange={(e) =>
                          handleField(order._id, "courierName", e.target.value)
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-500 mb-1">
                        Tracking No.
                      </label>
                      <input
                        placeholder="AWB / Receipt ID"
                        value={form.trackingNumber || ""}
                        onChange={(e) =>
                          handleField(
                            order._id,
                            "trackingNumber",
                            e.target.value,
                          )
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-500 mb-1">
                        Receipt URL (opt.)
                      </label>
                      <input
                        placeholder="https://..."
                        value={form.receiptUrl || ""}
                        onChange={(e) =>
                          handleField(order._id, "receiptUrl", e.target.value)
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>

                    <button
                      onClick={() => handleUpdate(order._id)}
                      disabled={savingId === order._id}
                      className="w-full px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 cursor-pointer"
                    >
                      {savingId === order._id ? "Updating..." : "Update"}
                    </button>
                  </div>

                  {/* Show customer return courier info if submitted */}
                  {order.returnDetails?.trackingNumber && (
                    <div className="mt-3 bg-purple-50 border border-purple-100 rounded-lg p-3 text-xs text-purple-800">
                      <strong>Customer Return Courier:</strong>{" "}
                      {order.returnDetails.courierName} · Tracking:{" "}
                      {order.returnDetails.trackingNumber}
                      {order.returnDetails.reason && (
                        <> · Reason: {order.returnDetails.reason}</>
                      )}
                    </div>
                  )}

                  {order.status === "return_received" && (
                    <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-slate-600">
                        Return received. You can now issue the dummy refund of{" "}
                        <strong>₹{order.totalAmount}</strong>.
                      </p>
                      <button
                        onClick={() => handleRefund(order)}
                        disabled={savingId === order._id}
                        className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                      >
                        {savingId === order._id
                          ? "Processing..."
                          : "Process Dummy Refund"}
                      </button>
                    </div>
                  )}

                  {order.status === "refunded" &&
                    order.refundDetails?.refundedAt && (
                      <div className="mt-3 bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs text-emerald-800">
                        <strong>Refund Completed:</strong> ₹
                        {order.refundDetails.amount} · Ref:{" "}
                        {order.refundDetails.referenceId} ·{" "}
                        {new Date(
                          order.refundDetails.refundedAt,
                        ).toLocaleDateString()}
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
