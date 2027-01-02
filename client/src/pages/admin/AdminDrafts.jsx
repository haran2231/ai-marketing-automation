import { useEffect, useState } from "react";
import axios from "axios";

const API_BASE = "http://localhost:5000";

export default function AdminDrafts() {
  const [drafts, setDrafts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState(null);

  const token = localStorage.getItem("token");
  const authHeaders = { Authorization: `Bearer ${token}` };

  const fetchDrafts = async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await axios.get(`${API_BASE}/api/drafts`, {
        headers: authHeaders,
      });
      setDrafts(Array.isArray(data) ? data : data.drafts || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load drafts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrafts();
  }, []);

  const handleAction = async (id, action) => {
    try {
      setActionId(id);
      const { data } = await axios.patch(
        `${API_BASE}/api/drafts/${id}/${action}`,
        {},
        { headers: authHeaders }
      );
      setDrafts((prev) =>
        prev.map((d) => (d._id === id ? { ...d, status: data.status } : d))
      );
    } catch (err) {
      alert(err.response?.data?.message || `Failed to ${action} draft`);
    } finally {
      setActionId(null);
    }
  };

  const handleSend = async (id) => {
    try {
      setActionId(id);
      const { data } = await axios.post(
        `${API_BASE}/api/drafts/${id}/send`,
        {},
        { headers: authHeaders }
      );
      setDrafts((prev) =>
        prev.map((d) => (d._id === id ? { ...d, status: data.status } : d))
      );
    } catch (err) {
      alert(err.response?.data?.message || "Failed to send draft");
    } finally {
      setActionId(null);
    }
  };

  const badgeClass = (status) => {
    switch (status) {
      case "approved":
        return "bg-emerald-100 text-emerald-800";
      case "rejected":
        return "bg-red-100 text-red-800";
      case "sent":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-amber-100 text-amber-800";
    }
  };

  if (loading) return <div className="p-6 text-gray-600">Loading email drafts...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">AI Email Draft Approvals</h1>
        <button
          onClick={fetchDrafts}
          className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg"
        >
          Refresh
        </button>
      </div>

      {drafts.length === 0 ? (
        <p className="text-gray-500">No drafts generated yet.</p>
      ) : (
        <div className="space-y-4">
          {drafts.map((draft) => (
            <div
              key={draft._id}
              className="border border-gray-200 rounded-xl p-5 bg-white shadow-sm"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                      {draft.emailType.replace("_", " ")}
                    </span>
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${badgeClass(
                        draft.status
                      )}`}
                    >
                      {draft.status.replace("_", " ")}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-gray-900">{draft.subject}</h2>
                  <p className="text-sm text-gray-500">To: {draft.toEmail}</p>
                </div>

                {draft.status === "pending_approval" && (
                  <div className="flex gap-2 shrink-0">
                    <button
                      disabled={actionId === draft._id}
                      onClick={() => handleAction(draft._id, "approve")}
                      className="px-4 py-1.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-50"
                    >
                      Approve
                    </button>
                    <button
                      disabled={actionId === draft._id}
                      onClick={() => handleAction(draft._id, "reject")}
                      className="px-4 py-1.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                )}

                {draft.status === "approved" && (
                  <button
                    disabled={actionId === draft._id}
                    onClick={() => handleSend(draft._id)}
                    className="px-4 py-1.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50 shrink-0"
                  >
                    {actionId === draft._id ? "Sending..." : "Send Email"}
                  </button>
                )}
              </div>

              <div className="mt-4 p-4 bg-gray-50 rounded-lg text-sm text-gray-700 whitespace-pre-line">
                <p className="font-semibold text-gray-900 mb-1">{draft.headline}</p>
                <p>{draft.body}</p>
                <p className="mt-2 font-medium text-indigo-600">CTA: {draft.ctaText}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}