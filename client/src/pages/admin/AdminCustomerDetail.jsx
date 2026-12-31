import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../../api/axios";

const EVENT_COLORS = {
  product_viewed: "bg-slate-100 text-slate-700",
  added_to_cart: "bg-amber-100 text-amber-800",
  removed_from_cart: "bg-red-50 text-red-600",
  order_placed: "bg-blue-100 text-blue-800",
  order_packed: "bg-indigo-100 text-indigo-800",
  order_dispatched: "bg-sky-100 text-sky-800",
  order_delivered: "bg-emerald-100 text-emerald-800",
  order_cancelled: "bg-red-100 text-red-700",
  return_requested: "bg-orange-100 text-orange-800",
  return_dispatched: "bg-purple-100 text-purple-800",
  return_received: "bg-teal-100 text-teal-800",
  order_refunded: "bg-emerald-200 text-emerald-900",
};

export default function AdminCustomerDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/auth/customers/${id}/timeline`)
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p className="p-8 text-slate-500">Loading customer profile...</p>;
  if (!data?.customer) {
    return (
      <div className="p-8">
        <p className="text-red-600 mb-3">Customer not found.</p>
        <Link to="/admin/customers" className="text-teal-600 hover:underline text-sm">
          ← Back to Customers
        </Link>
      </div>
    );
  }

  const { customer, events, orders, cartItems } = data;

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
              Customer Profile
            </p>
            <h1 className="text-2xl font-bold text-slate-900">{customer.name}</h1>
            <p className="text-sm text-slate-500">
              {customer.email} · {customer.mobile || "No mobile"} ·{" "}
              {customer.address?.city || "No city"}
            </p>
          </div>
          <Link to="/admin/customers" className="text-sm text-teal-600 hover:underline">
            ← Back to Customers
          </Link>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <p className="text-xs uppercase text-slate-500">Tracked Events</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{events.length}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <p className="text-xs uppercase text-slate-500">Total Orders</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{orders.length}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <p className="text-xs uppercase text-slate-500">Active Cart Items</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">
              {cartItems.reduce((sum, i) => sum + i.quantity, 0)}
            </p>
          </div>
        </div>

        {/* Current Abandoned Cart */}
        {cartItems.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-amber-900 mb-3">
              Items Currently Left in Cart
            </h2>
            <div className="flex flex-wrap gap-3">
              {cartItems.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-amber-200 rounded-xl px-3 py-2 flex items-center gap-3 text-sm"
                >
                  {item.product?.imageUrl && (
                    <img
                      src={item.product.imageUrl}
                      alt={item.product.name}
                      className="w-10 h-10 rounded object-cover"
                    />
                  )}
                  <div>
                    <p className="font-medium text-slate-900">
                      {item.product?.name || "Product"}
                    </p>
                    <p className="text-xs text-slate-500">
                      Qty: {item.quantity} · ₹{item.product?.price || 0}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Activity Timeline */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">
            Activity Timeline
          </h2>
          {events.length === 0 ? (
            <p className="text-sm text-slate-500">No tracked events yet.</p>
          ) : (
            <ul className="space-y-3">
              {events.map((ev) => (
                <li
                  key={ev._id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        EVENT_COLORS[ev.eventType] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {ev.eventType.replace(/_/g, " ")}
                    </span>
                    <span className="text-sm text-slate-700">
                      {ev.metadata?.productName
                        ? `${ev.metadata.productName} (${ev.metadata.ageGroup || ""})`
                        : ev.metadata?.totalAmount
                        ? `Order ₹${ev.metadata.totalAmount}`
                        : ev.metadata?.reason || ""}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    {new Date(ev.createdAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}