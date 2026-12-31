import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";

export default function Register() {
  const { setUser } = useAuth(); // optional if exposed; otherwise reload/navigate
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1 = details, 2 = verify OTP
  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
    dob: "",
    whatsappNumber: "",
    password: "",
  });
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      await api.post("/auth/send-otp", { email: form.email });
      setMessage(`OTP sent to ${form.email}`);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to send OTP");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyRegister = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await api.post("/auth/register", { ...form, otp });
      localStorage.setItem("token", res.data.token);
      if (setUser) setUser(res.data.user);
      navigate("/");
      window.location.reload();
    } catch (err) {
      setError(err.response?.data?.message || "Invalid or expired OTP");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] bg-slate-50 flex items-center justify-center px-6 py-12">
      <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-sm p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
          {step === 1 ? "Step 1 of 2" : "Step 2 of 2"}
        </p>
        <h1 className="text-2xl font-bold text-slate-900 mt-1">
          {step === 1 ? "Create your account" : "Verify Email OTP"}
        </h1>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>
        )}
        {message && (
          <div className="mt-4 p-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm">
            {message}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleSendOtp} className="mt-6 space-y-4">
            <input
              name="name"
              type="text"
              required
              placeholder="Full Name"
              value={form.name}
              onChange={handleChange}
              className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
            />
            <input
              name="email"
              type="email"
              required
              placeholder="Email Address"
              value={form.email}
              onChange={handleChange}
              className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
            />
            <input
              name="mobile"
              type="tel"
              required
              placeholder="Mobile Number"
              value={form.mobile}
              onChange={handleChange}
              className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
            />
            <input
              name="whatsappNumber"
              type="tel"
              required
              placeholder="WhatsApp Number"
              value={form.whatsappNumber}
              onChange={handleChange}
              className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
            />
            <div>
              <label className="block text-xs text-slate-500 mb-1">Date of Birth</label>
              <input
                name="dob"
                type="date"
                required
                value={form.dob}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
              />
            </div>
            <input
              name="password"
              type="password"
              required
              minLength={6}
              placeholder="Password (min 6 chars)"
              value={form.password}
              onChange={handleChange}
              className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg transition cursor-pointer"
            >
              {submitting ? "Sending OTP..." : "Send Email OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyRegister} className="mt-6 space-y-4">
            <input
              type="text"
              required
              maxLength={6}
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-center text-lg tracking-widest font-semibold"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg transition cursor-pointer"
            >
              {submitting ? "Verifying..." : "Verify & Create Account"}
            </button>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="w-full text-sm text-slate-600 hover:underline"
            >
              ← Edit details / Resend OTP
            </button>
          </form>
        )}

        <p className="text-sm text-slate-600 text-center mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-teal-600 font-semibold hover:underline">
            Login here
          </Link>
        </p>
      </div>
    </div>
  );
}