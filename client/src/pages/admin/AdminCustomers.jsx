import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";

const SEGMENTS = [
  { key: "all", label: "All Customers" },
  { key: "abandoned_cart", label: "Abandoned Cart" },
  { key: "buyers", label: "Buyers" },
];

export default function AdminCustomers() {
  const [segment, setSegment] = useState("all");
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/auth/customers/audience?segment=${segment}`)
      .then((res) => setCustomers(res.data.customers || []))
      .catch(() => setCustomers([]))
      .finally(() => setLoading(false));
  }, [segment]);

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Customers & Audience Filter
            </h1>
            <p className="text-sm text-slate-500">
              {customers.length} customer(s) in this segment
            </p>
          </div>
          <Link to="/admin" className="text-sm text-teal-600 hover:underline">
            ← Back to Dashboard
          </Link>
        </div>

        {/* Segment Filter Tabs */}
        <div className="flex flex-wrap gap-2 mb-5">
          {SEGMENTS.map((s) => (
            <button
              key={s.key}
              onClick={() => setSegment(s.key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                segment === s.key
                  ? "bg-teal-600 text-white shadow-sm"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          {loading ? (
            <p className="p-6 text-slate-500">Loading customers...</p>
          ) : customers.length === 0 ? (
            <p className="p-6 text-slate-500">
              No customers found for "{segment.replace("_", " ")}".
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Mobile</th>
                  {segment === "abandoned_cart" && (
                    <th className="px-5 py-3">Cart Value</th>
                  )}
                  <th className="px-5 py-3">City</th>
                  <th className="px-5 py-3 text-right">Timeline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-medium text-slate-900">{c.name}</td>
                    <td className="px-5 py-3 text-slate-600">{c.email}</td>
                    <td className="px-5 py-3 text-slate-600">{c.mobile || "—"}</td>
                    {segment === "abandoned_cart" && (
                      <td className="px-5 py-3 font-semibold text-amber-700">
                        ₹{c.cartValue || 0} ({c.cartItemCount || 0} items)
                      </td>
                    )}
                    <td className="px-5 py-3 text-slate-600">
                      {c.address?.city || "—"}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        to={`/admin/customers/${c._id}`}
                        className="px-3 py-1 rounded-md border border-teal-500 text-teal-700 text-xs font-medium hover:bg-teal-50"
                      >
                        View Timeline
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}