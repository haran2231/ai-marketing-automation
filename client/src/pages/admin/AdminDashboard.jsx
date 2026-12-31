import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalCustomers: 0,
    totalOrders: 0,
    totalEvents: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/auth/admin/stats")
      .then((res) => setStats(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    {
      label: "Total Products",
      value: stats.totalProducts,
      link: "/admin/products",
    },
    {
      label: "Registered Customers",
      value: stats.totalCustomers,
      link: "/admin/customers",
    },
    { label: "Total Orders", value: stats.totalOrders, link: "/admin" },
    { label: "Tracked Events", value: stats.totalEvents, link: "/admin" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
              Admin Panel
            </p>
            <h1 className="text-2xl font-bold text-slate-900">
              Dashboard Overview
            </h1>
          </div>
          <div className="flex gap-3">
            <Link
              to="/admin/products"
              className="px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"
            >
              View Products
            </Link>
            <Link
              to="/admin/customers"
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50"
            >
              View Customers
            </Link>

            <Link
              to="/admin/orders"
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50"
            >
              Manage Orders
            </Link>
          </div>
        </div>

        {loading ? (
          <p className="text-slate-500">Loading stats...</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {cards.map((card) => (
              <Link
                key={card.label}
                to={card.link}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-teal-400 transition"
              >
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                  {card.label}
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-2">
                  {card.value}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
