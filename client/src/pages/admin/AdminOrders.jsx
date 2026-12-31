import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import { exportToExcel } from "../../utils/exportToExcel";

const STATUS_OPTIONS = [
  "placed",
  "packed",
  "dispatched",
  "delivered",
  "return_requested",
  "return_dispatched",
  "return_received",
  "refunded",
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
  refunded: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-red-100 text-red-700",
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState({
    totalOrders: 0,
    totalTurnover: 0,
    totalRefunded: 0,
    netTurnover: 0,
    dailyTurnover: [],
  });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState({});
  const [savingId, setSavingId] = useState(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [yearFilter, setYearFilter] = useState(String(new Date().getFullYear()));

  const loadOrders = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter && statusFilter !== "all") params.set("status", statusFilter);
    if (dateFilter) params.set("date", dateFilter);
    else if (monthFilter && yearFilter) {
      params.set("month", monthFilter);
      params.set("year", yearFilter);
    } else if (yearFilter) {
      params.set("year", yearFilter);
    }

    api
      .get(`/orders/admin/all?${params.toString()}`)
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.orders || [];
        setOrders(list);

        if (res.data?.summary) {
          setSummary(res.data.summary);
        } else {
          const totalTurnover = list
            .filter((o) => o.status !== "cancelled")
            .reduce((sum, o) => sum + (o.totalAmount || 0), 0);
          setSummary({
            totalOrders: list.length,
            totalTurnover,
            totalRefunded: 0,
            netTurnover: totalTurnover,
            dailyTurnover: [],
          });
        }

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
      .catch((err) => {
        console.error("Failed to load orders:", err);
        setOrders([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter, dateFilter, monthFilter, yearFilter]);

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

  const handleRefund = async (order) => {
    const confirmed = window.confirm(
      `Issue dummy refund of ₹${order.totalAmount} for Order #${order._id
        .slice(-6)
        .toUpperCase()}? (Amount will be credited within 24–48 hours.)`
    );
    if (!confirmed) return;

    setSavingId(order._id);
    try {
      await api.put(`/orders/${order._id}/refund`, {
        amount: order.totalAmount,
        note: "Refund initiated. Amount will be credited to your original payment method within 24–48 hours.",
      });
      loadOrders();
    } catch (err) {
      alert(err.response?.data?.message || "Could not process refund");
    } finally {
      setSavingId(null);
    }
  };

  const handleExportOrders = () => {
    const rows = orders.map((o) => ({
      OrderID: o._id.slice(-6).toUpperCase(),
      Date: new Date(o.createdAt).toLocaleDateString(),
      Customer: o.user?.name || "",
      Email: o.user?.email || "",
      Mobile: o.user?.mobile || "",
      City: o.shippingAddress?.city || "",
      Items: o.items?.length || 0,
      Amount: o.totalAmount,
      Status: o.status,
      Courier: o.dispatchDetails?.courierName || "",
      TrackingNo: o.dispatchDetails?.trackingNumber || "",
      RefundAmount: o.refundDetails?.amount || 0,
      RefundRef: o.refundDetails?.referenceId || "",
    }));
    exportToExcel(rows, `orders_${statusFilter}_${yearFilter || "all"}`);
  };

  const handleExportDailyTurnover = () => {
    exportToExcel(summary.dailyTurnover, `daily_turnover_${yearFilter || "all"}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Orders, Tracking & Turnover
            </h1>
            <p className="text-sm text-slate-500">
              Filter orders by date/month/year, track daily revenue, and export to Excel
            </p>
          </div>
          <Link to="/admin" className="text-sm text-teal-600 hover:underline">
            ← Back to Dashboard
          </Link>
        </div>

        {/* Turnover Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-5">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs uppercase text-slate-500">Filtered Orders</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{summary.totalOrders}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs uppercase text-slate-500">Gross Turnover</p>
            <p className="text-2xl font-bold text-teal-700 mt-1">₹{summary.totalTurnover}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs uppercase text-slate-500">Refunded</p>
            <p className="text-2xl font-bold text-red-600 mt-1">₹{summary.totalRefunded}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs uppercase text-slate-500">Net Revenue</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">₹{summary.netTurnover}</p>
          </div>
        </div>

        {/* Filter & Export Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
            >
              <option value="all">All Statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1">Exact Date</label>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1">Month</label>
            <select
              value={monthFilter}
              disabled={Boolean(dateFilter)}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white disabled:opacity-50"
            >
              <option value="">All Months</option>
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>{m}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1">Year</label>
            <input
              type="number"
              placeholder="2026"
              disabled={Boolean(dateFilter)}
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="w-24 border border-slate-300 rounded-lg px-3 py-1.5 text-sm disabled:opacity-50"
            />
          </div>

          <button
            onClick={() => {
              setStatusFilter("all");
              setDateFilter("");
              setMonthFilter("");
              setYearFilter("");
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Clear Filters
          </button>

          <div className="ml-auto flex flex-wrap gap-2">
            <button
              onClick={handleExportOrders}
              disabled={orders.length === 0}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              Export Orders (.xlsx)
            </button>
            <button
              onClick={handleExportDailyTurnover}
              disabled={summary.dailyTurnover.length === 0}
              className="px-3.5 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
            >
              Export Daily Turnover (.xlsx)
            </button>
          </div>
        </div>

        {/* Daily Turnover Breakdown Table */}
        {summary.dailyTurnover.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 overflow-x-auto">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Daily Turnover</h2>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase">
                <tr>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Orders</th>
                  <th className="px-3 py-2">Turnover</th>
                  <th className="px-3 py-2">Refunded</th>
                  <th className="px-3 py-2">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.dailyTurnover.map((d) => (
                  <tr key={d.date}>
                    <td className="px-3 py-2 font-medium text-slate-800">{d.date}</td>
                    <td className="px-3 py-2">{d.orders}</td>
                    <td className="px-3 py-2 text-teal-700 font-medium">₹{d.turnover}</td>
                    <td className="px-3 py-2 text-red-600">₹{d.refunded}</td>
                    <td className="px-3 py-2 text-emerald-700 font-semibold">
                      ₹{d.turnover - d.refunded}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Orders List */}
        {loading ? (
          <p className="text-slate-500">Loading orders...</p>
        ) : orders.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-slate-500">
            No orders found for the selected filters.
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
                          ({order.user?.email} · {order.user?.mobile || "no mobile"})
                        </span>
                      </p>
                      <p className="text-sm text-slate-600 mt-1">
                        {order.items?.length || 0} item(s) ·{" "}
                        <strong>₹{order.totalAmount}</strong> · City:{" "}
                        {order.shippingAddress?.city || "—"}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                        STATUS_BADGE[order.status] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {order.status.replace(/_/g, " ")}
                    </span>
                  </div>

                  {/* Manual Update Controls */}
                  <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Status</label>
                      <select
                        value={form.status || order.status}
                        onChange={(e) => handleField(order._id, "status", e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s.replace(/_/g, " ")}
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
                          handleField(order._id, "trackingNumber", e.target.value)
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

                  {/* Customer Return Courier Info */}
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

                  {/* Dummy Refund Action (enabled for return_received & cancelled) */}
                  {(order.status === "return_received" ||
                    order.status === "cancelled") && (
                    <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-slate-600">
                        {order.status === "cancelled"
                          ? "Order cancelled by customer."
                          : "Return received."}{" "}
                        You can now issue the dummy refund of{" "}
                        <strong>₹{order.totalAmount}</strong> (24–48 hrs processing time).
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

                  {/* Completed Refund Info */}
                  {order.status === "refunded" && order.refundDetails?.refundedAt && (
                    <div className="mt-3 bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs text-emerald-800">
                      <strong>Refund Completed:</strong> ₹{order.refundDetails.amount} · Ref:{" "}
                      {order.refundDetails.referenceId} ·{" "}
                      {new Date(order.refundDetails.refundedAt).toLocaleDateString()}
                      <p className="mt-1 text-emerald-700">
                        Amount will be reflected in the customer&apos;s account within 24–48 hours.
                      </p>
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