import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import { exportToExcel } from "../../utils/exportToExcel";

const SEGMENTS = [
  { key: "all", label: "All Customers" },
  { key: "abandoned_cart", label: "Abandoned Cart" },
  { key: "not_purchased", label: "Registered, Not Purchased" },
  { key: "buyers", label: "Purchased" },
  { key: "cancelled", label: "Cancelled Orders" },
  { key: "return_requested", label: "Return Requested" },
  { key: "refunded", label: "Refund Sent" },
  { key: "birthday_today", label: "Birthday Today" },
  { key: "birthday_month", label: "Birthday by Month/Date" },
];

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export default function AdminCustomers() {
  const [segment, setSegment] = useState("all");
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [day, setDay] = useState("");
  const [city, setCity] = useState("");
  const [ageGroup, setAgeGroup] = useState("");
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState(null);

  const loadAudience = () => {
    setLoading(true);
    const params = new URLSearchParams({ segment });
    if (segment === "birthday_month") {
      if (month) params.set("month", month);
      if (day) params.set("day", day);
    }
    if (city.trim()) params.set("city", city.trim());
    if (ageGroup) params.set("ageGroup", ageGroup);

    api
      .get(`/auth/customers/audience?${params.toString()}`)
      .then((res) => setCustomers(res.data.customers || []))
      .catch(() => setCustomers([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAudience();
  }, [segment, month, day, ageGroup]);

  const handleExportCustomers = () => {
    const rows = customers.map((c) => ({
      Name: c.name || "",
      Email: c.email || "",
      Mobile: c.mobile || "",
      WhatsApp: c.whatsappNumber || "",
      DOB: c.dob ? new Date(c.dob).toLocaleDateString() : "",
      City: c.address?.city || "",
      Verified: c.isVerified ? "Yes" : "No",
      CartItems: segment === "abandoned_cart" ? c.cartItemCount || 0 : "",
      CartValue: segment === "abandoned_cart" ? c.cartValue || 0 : "",
      JoinedDate: c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "",
    }));

    exportToExcel(rows, `customers_${segment}`);
  };

  const handleBirthdayWish = async (c) => {
    setSendingId(c._id);
    try {
      await api.post(`/auth/customers/${c._id}/birthday-wish`);
      alert(`Birthday wish sent to ${c.email}`);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to send birthday wish");
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Customers & Advanced Audience Filters
            </h1>
            <p className="text-sm text-slate-500">
              {customers.length} customer(s) matching current filter
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleExportCustomers}
              disabled={customers.length === 0}
              className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              Export Excel ({customers.length})
            </button>
            <Link to="/admin" className="text-sm text-teal-600 hover:underline">
              ← Back to Dashboard
            </Link>
          </div>
        </div>

        {/* Segment Tabs */}
        <div className="flex flex-wrap gap-2 mb-4">
          {SEGMENTS.map((s) => (
            <button
              key={s.key}
              onClick={() => setSegment(s.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                segment === s.key
                  ? "bg-teal-600 text-white shadow-sm"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Extra Filters Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 mb-5 flex flex-wrap gap-3 items-end">
          {segment === "birthday_month" && (
            <>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Month
                </label>
                <select
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                >
                  {MONTHS.map((m, i) => (
                    <option key={m} value={i + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Day (optional)
                </label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  placeholder="1-31"
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                  className="w-24 border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs text-slate-500 mb-1">
              Age Group Interest
            </label>
            <select
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
            >
              <option value="">All Ages</option>
              <option value="0-2 yrs">0-2 yrs</option>
              <option value="3-5 yrs">3-5 yrs</option>
              <option value="6-8 yrs">6-8 yrs</option>
              <option value="9-12 yrs">9-12 yrs</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1">City</label>
            <input
              placeholder="e.g., Coimbatore"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
            />
          </div>

          <button
            onClick={loadAudience}
            className="px-4 py-1.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 cursor-pointer"
          >
            Apply City Filter
          </button>
        </div>

        {/* Results Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          {loading ? (
            <p className="p-6 text-slate-500">Loading customers...</p>
          ) : customers.length === 0 ? (
            <p className="p-6 text-slate-500">
              No customers match "{segment.replace(/_/g, " ")}".
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">DOB</th>
                  {segment === "abandoned_cart" && (
                    <th className="px-5 py-3">Cart Value</th>
                  )}
                  <th className="px-5 py-3">City</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {c.name}
                    </td>
                    <td className="px-5 py-3 text-slate-600">{c.email}</td>
                    <td className="px-5 py-3 text-slate-600">
                      {c.dob ? new Date(c.dob).toLocaleDateString() : "—"}
                    </td>
                    {segment === "abandoned_cart" && (
                      <td className="px-5 py-3 font-semibold text-amber-700">
                        ₹{c.cartValue || 0} ({c.cartItemCount || 0} items)
                      </td>
                    )}
                    <td className="px-5 py-3 text-slate-600">
                      {c.address?.city || "—"}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap space-x-2">
                      {(segment === "birthday_today" ||
                        segment === "birthday_month") && (
                        <button
                          onClick={() => handleBirthdayWish(c)}
                          disabled={sendingId === c._id}
                          className="px-3 py-1 rounded-md bg-amber-500 text-white text-xs font-medium hover:bg-amber-600 disabled:opacity-60 cursor-pointer"
                        >
                          {sendingId === c._id ? "Sending..." : "Send Wish"}
                        </button>
                      )}
                      <Link
                        to={`/admin/customers/${c._id}`}
                        className="px-3 py-1 rounded-md border border-teal-500 text-teal-700 text-xs font-medium hover:bg-teal-50"
                      >
                        Timeline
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