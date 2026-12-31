import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";

export default function Profile() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
    addressLine: "",
    city: "",
    pincode: "",
  });
  const [status, setStatus] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/login");
      return;
    }
    if (user) {
      setForm({
        name: user.name || "",
        email: user.email || "",
        mobile: user.mobile || "",
        addressLine: user.address?.addressLine || "",
        city: user.address?.city || "",
        pincode: user.address?.pincode || "",
      });
    }
  }, [user, loading, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: "", text: "" });
    try {
      await api.put("/auth/profile", {
        name: form.name,
        email: form.email,
        mobile: form.mobile,
        address: {
          addressLine: form.addressLine,
          city: form.city,
          pincode: form.pincode,
        },
      });
      setStatus({ type: "success", text: "Profile updated successfully!" });
    } catch (err) {
      setStatus({
        type: "error",
        text: err.response?.data?.message || "Failed to update profile",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="p-8 text-slate-500">Loading profile...</p>;

  return (
    <div className="min-h-[80vh] bg-slate-50 py-10 px-6">
      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
        <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
        <p className="text-sm text-slate-500 mt-1">
          Update your personal details and delivery address.
        </p>

        {status.text && (
          <div
            className={`mt-4 p-3 rounded-lg text-sm ${
              status.type === "success"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {status.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {[
            { name: "name", label: "Full Name", type: "text" },
            { name: "email", label: "Email ID", type: "email" },
            { name: "mobile", label: "Mobile Number", type: "tel" },
            { name: "addressLine", label: "Address Line", type: "text" },
            { name: "city", label: "City", type: "text" },
            { name: "pincode", label: "Pincode", type: "text" },
          ].map((field) => (
            <div key={field.name}>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {field.label}
              </label>
              <input
                type={field.type}
                value={form[field.name]}
                onChange={(e) => setForm({ ...form, [field.name]: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          ))}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white font-semibold rounded-lg transition cursor-pointer"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>
    </div>
  );
}