import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";

const TRIGGER_OPTIONS = [
  { value: "user_registered", label: "User Registered" },
  { value: "product_viewed", label: "Product Viewed" },
  { value: "added_to_cart", label: "Added to Cart" },
  { value: "cart_abandoned", label: "Cart Abandoned" },
  { value: "order_placed", label: "Order Placed" },
  { value: "order_delivered", label: "Order Delivered" },
  { value: "return_requested", label: "Return Requested" },
  { value: "order_cancelled", label: "Order Cancelled" },
];

const DELAY_UNIT_OPTIONS = [
  { value: "seconds", label: "Seconds (Demo)" },
  { value: "minutes", label: "Minutes" },
  { value: "hours", label: "Hours" },
  { value: "days", label: "Days" },
];

const formatWaitLabel = (step) => {
  const val = step.delayValue ?? step.delayMinutes ?? 0;
  const unit = step.delayUnit || "minutes";
  const shortMap = {
    seconds: "sec",
    minutes: "min",
    hours: "hr",
    days: "day",
  };
  return `${val} ${shortMap[unit] || "min"}`;
};

const initialForm = {
  name: "",
  triggerEvent: "cart_abandoned",
  isActive: true,
  steps: [
    {
      type: "wait",
      delayValue: 15,
      delayUnit: "seconds",
      delayMinutes: 0,
      subject: "",
      body: "",
    },
    {
      type: "send_email",
      delayValue: 0,
      delayUnit: "minutes",
      delayMinutes: 0,
      subject: "Forgot something in your cart?",
      body: "Hi {{name}}, your LittleKite picks are still waiting for you!",
    },
  ],
};

export default function AdminJourneys() {
  const [journeys, setJourneys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadJourneys = () => {
    setLoading(true);
    api
      .get("/journeys")
      .then((res) => setJourneys(Array.isArray(res.data) ? res.data : []))
      .catch(() => setJourneys([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadJourneys();
  }, []);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(initialForm);
    setError("");
    setShowForm(true);
  };

  const openEditForm = (journey) => {
    setEditingId(journey._id);
    setForm({
      name: journey.name || "",
      triggerEvent: journey.triggerEvent || "cart_abandoned",
      isActive: Boolean(journey.isActive),
      steps: (journey.steps || []).map((s) => ({
        type: s.type || "wait",
        delayValue: s.delayValue ?? s.delayMinutes ?? 0,
        delayUnit: s.delayUnit || "minutes",
        delayMinutes: s.delayMinutes ?? 0,
        subject: s.subject || "",
        body: s.body || "",
      })),
    });
    setError("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(initialForm);
    setError("");
  };

  const addStep = (type) => {
    const newStep =
      type === "wait"
        ? {
            type: "wait",
            delayValue: 15,
            delayUnit: "seconds",
            delayMinutes: 0,
            subject: "",
            body: "",
          }
        : {
            type: "send_email",
            delayValue: 0,
            delayUnit: "minutes",
            delayMinutes: 0,
            subject: "",
            body: "",
          };
    setForm((prev) => ({ ...prev, steps: [...prev.steps, newStep] }));
  };

  const updateStep = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      steps: prev.steps.map((step, i) =>
        i === index ? { ...step, [field]: value } : step
      ),
    }));
  };

  const removeStep = (index) => {
    setForm((prev) => ({
      ...prev,
      steps: prev.steps.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.steps.length === 0) {
      setError("Add at least one step (Wait or Send Email).");
      return;
    }

    const payload = {
      name: form.name.trim(),
      triggerEvent: form.triggerEvent,
      isActive: form.isActive,
      steps: form.steps.map((s) => {
        const val = s.type === "wait" ? Math.max(0, Number(s.delayValue)) : 0;
        const unit = s.delayUnit || "minutes";
        return {
          type: s.type,
          delayValue: val,
          delayUnit: unit,
          delayMinutes: unit === "minutes" ? val : 0,
          subject: s.type === "send_email" ? s.subject.trim() : "",
          body: s.type === "send_email" ? s.body : "",
        };
      }),
    };

    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/journeys/${editingId}`, payload);
      } else {
        await api.post("/journeys", payload);
      }
      handleCloseForm();
      loadJourneys();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save journey");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      await api.patch(`/journeys/${id}/toggle`);
      loadJourneys();
    } catch (err) {
      alert(err.response?.data?.message || "Could not update status");
    }
  };

  const handleDelete = async (journey) => {
    if (!window.confirm(`Delete journey "${journey.name}"?`)) return;
    try {
      await api.delete(`/journeys/${journey._id}`);
      if (editingId === journey._id) handleCloseForm();
      loadJourneys();
    } catch (err) {
      alert(err.response?.data?.message || "Could not delete journey");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Journey Builder
            </h1>
            <p className="text-sm text-slate-500">
              Automate customer emails: Trigger → Wait (Agenda) → Send Email
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={showForm ? handleCloseForm : openCreateForm}
              className="px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
            >
              {showForm ? "Close Form" : "+ New Journey"}
            </button>
            <Link to="/admin" className="text-sm text-teal-600 hover:underline">
              ← Dashboard
            </Link>
          </div>
        </div>

        {/* Create / Edit Journey Form */}
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-8 space-y-5"
          >
            <h2 className="text-lg font-semibold text-slate-900">
              {editingId ? "Edit Journey" : "Create Automation Journey"}
            </h2>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
                {error}
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Journey Name
                </label>
                <input
                  required
                  placeholder="e.g., Abandoned Cart Reminder"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Trigger Event
                </label>
                <select
                  value={form.triggerEvent}
                  onChange={(e) =>
                    setForm({ ...form, triggerEvent: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2 text-sm bg-white"
                >
                  {TRIGGER_OPTIONS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm({ ...form, isActive: e.target.checked })
                }
                className="rounded border-slate-300 text-teal-600"
              />
              Active (enroll matching events immediately)
            </label>

            {/* Steps Builder */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-800">
                  Steps ({form.steps.length})
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => addStep("wait")}
                    className="px-3 py-1.5 rounded-lg border border-amber-400 text-amber-700 text-xs font-semibold hover:bg-amber-50 cursor-pointer"
                  >
                    + Add Wait Step
                  </button>
                  <button
                    type="button"
                    onClick={() => addStep("send_email")}
                    className="px-3 py-1.5 rounded-lg border border-teal-500 text-teal-700 text-xs font-semibold hover:bg-teal-50 cursor-pointer"
                  >
                    + Add Email Step
                  </button>
                </div>
              </div>

              {form.steps.map((step, idx) => (
                <div
                  key={idx}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        step.type === "wait"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-teal-100 text-teal-800"
                      }`}
                    >
                      Step {idx + 1}:{" "}
                      {step.type === "wait" ? "Wait" : "Send Email"}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeStep(idx)}
                      className="text-xs text-red-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>

                  {step.type === "wait" ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="text-xs text-slate-600">Delay:</label>
                      <input
                        type="number"
                        min="0"
                        value={step.delayValue}
                        onChange={(e) =>
                          updateStep(idx, "delayValue", e.target.value)
                        }
                        className="w-24 border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                      />
                      <select
                        value={step.delayUnit || "minutes"}
                        onChange={(e) =>
                          updateStep(idx, "delayUnit", e.target.value)
                        }
                        className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                      >
                        {DELAY_UNIT_OPTIONS.map((u) => (
                          <option key={u.value} value={u.value}>
                            {u.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <input
                        required
                        placeholder="Email Subject"
                        value={step.subject}
                        onChange={(e) =>
                          updateStep(idx, "subject", e.target.value)
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                      />
                      <textarea
                        required
                        rows="3"
                        placeholder="Email body... (Use {{name}} to personalize)"
                        value={step.body}
                        onChange={(e) =>
                          updateStep(idx, "body", e.target.value)
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleCloseForm}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 cursor-pointer"
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Journey"
                  : "Save Journey"}
              </button>
            </div>
          </form>
        )}

        {/* Saved Journeys List */}
        {loading ? (
          <p className="text-slate-500">Loading journeys...</p>
        ) : journeys.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
            No journeys yet. Click <strong>+ New Journey</strong> to build your
            first automation.
          </div>
        ) : (
          <div className="space-y-4">
            {journeys.map((j) => (
              <div
                key={j._id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="font-semibold text-slate-900 text-lg">
                        {j.name}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          j.isActive
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {j.isActive ? "Active" : "Paused"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Trigger:{" "}
                      <strong className="text-slate-700">
                        {j.triggerEvent.replace(/_/g, " ")}
                      </strong>{" "}
                      · Enrolled: <strong>{j.enrolledCount || 0}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggle(j._id)}
                      className="px-3 py-1 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {j.isActive ? "Pause" : "Resume"}
                    </button>
                    <button
                      onClick={() => openEditForm(j)}
                      className="px-3 py-1 rounded-md border border-teal-500 text-teal-700 text-xs font-medium hover:bg-teal-50 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(j)}
                      className="px-3 py-1 rounded-md border border-red-400 text-red-600 text-xs font-medium hover:bg-red-50 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* Visual Step Flow Preview */}
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-medium">
                    ⚡ {j.triggerEvent.replace(/_/g, " ")}
                  </span>
                  {(j.steps || []).map((step, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="text-slate-400">→</span>
                      {step.type === "wait" ? (
                        <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-medium">
                          ⏳ Wait {formatWaitLabel(step)}
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg bg-teal-100 text-teal-800 font-medium">
                          ✉️ {step.subject}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}