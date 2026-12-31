import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { useCart } from "../../context/CartContext";


export default function Checkout() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    addressLine: "",
    city: "",
    pincode: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);
  const { refreshCartCount } = useCart();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await api.post("/orders", form);
      setOrder(res.data);
      await refreshCartCount();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to place test order");
    } finally {
      setSubmitting(false);
    }
  };

  if (order) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md w-full text-center">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto text-xl font-bold">
            ✓
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-4">
            Test Order Placed!
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            Order ID:{" "}
            <span className="font-mono text-slate-800">{order._id}</span>
          </p>
          <p className="text-lg font-bold text-slate-900 mt-3">
            Total: ₹{order.totalAmount}
          </p>
          <button
            onClick={() => navigate("/")}
            className="mt-6 w-full py-2.5 bg-slate-900 text-white rounded-lg font-medium hover:bg-slate-800 cursor-pointer"
          >
            Back to Store
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-6">
      <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 p-8">
        <h1 className="text-2xl font-bold text-slate-900">Test Checkout</h1>
        <p className="text-xs text-slate-500 mt-1">
          Demo mode — no real payment will be charged.
        </p>

        {error && (
          <p className="mt-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {[
            { name: "fullName", label: "Full Name" },
            { name: "phone", label: "Phone Number" },
            { name: "addressLine", label: "Address" },
            { name: "city", label: "City" },
            { name: "pincode", label: "Pincode" },
          ].map((field) => (
            <div key={field.name}>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {field.label}
              </label>
              <input
                type="text"
                required
                value={form[field.name]}
                onChange={(e) =>
                  setForm({ ...form, [field.name]: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          ))}

          <button
           
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white font-semibold rounded-lg transition cursor-pointer"
          >
            {submitting ? "Placing Order..." : "Place Test Order"}
          </button>
        </form>
      </div>
    </div>
  );
}
