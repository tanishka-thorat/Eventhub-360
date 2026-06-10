import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

const allowedRoles = ["manager", "hr", "admin"];

export default function LeaveApprovalDashboard() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionState, setActionState] = useState({});
  const navigate = useNavigate();

  const userRole = useMemo(
    () => localStorage.getItem("role")?.toLowerCase() || "",
    []
  );

  const unauthorized = !allowedRoles.includes(userRole);

  useEffect(() => {
    if (unauthorized) {
      setLoading(false);
      return;
    }

    const fetchRequests = async () => {
      try {
        setError("");
        const response = await api.get("/leaves/approval");
        setRequests(response.data || []);
      } catch (err) {
        console.error(err);
        setError(
          err.response?.data?.message ||
            "Failed to load leave requests. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, [unauthorized]);

  const updateRequestStatus = async (leaveRequestId, status) => {
    setActionState((prev) => ({ ...prev, [leaveRequestId]: true }));
    setError("");

    try {
      await api.patch(`/leaves/${leaveRequestId}/status`, { status });
      setRequests((prev) =>
        prev.filter((request) => request.leave_request_id !== leaveRequestId)
      );
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message ||
          "Unable to update the request status. Please try again."
      );
    } finally {
      setActionState((prev) => ({ ...prev, [leaveRequestId]: false }));
    }
  };

  const getInitials = (name) => {
    if (!name) return "?";
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  const getInitialColor = (name) => {
    const colors = ["var(--indigo-500)", "var(--emerald-500)", "var(--amber-500)", "var(--rose-500)", "var(--sky-500)"];
    let hash = 0;
    for (let i = 0; i < (name || "").length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  if (unauthorized) {
    return (
      <div className="table-card" style={{ padding: "48px", textAlign: "center", color: "var(--rose-400)", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: "16px", opacity: 0.8 }}>
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
        </svg>
        <h3 style={{ fontSize: "18px", fontWeight: "600", color: "var(--slate-100)" }}>Access Denied</h3>
        <p style={{ marginTop: "8px", color: "var(--slate-500)", maxWidth: "400px" }}>
          This portal is reserved for Managers, HR, and Admin users only. You do not have the required permissions.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Leave Approval Workflows</h2>
          <p>Review, approve, or reject employee leave requests.</p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button className="btn btn-secondary" onClick={() => navigate("/dashboard")}>
            Dashboard
          </button>
          <button className="btn btn-secondary" onClick={() => navigate("/apply-leave")}>
            Apply Leave
          </button>
          <div className="btn btn-primary" style={{ cursor: "default", background: "var(--slate-800)", borderColor: "var(--slate-700)", color: "var(--slate-300)" }}>
            <span style={{ fontSize: "10px", color: "var(--slate-500)", marginRight: "6px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Role</span>
            {userRole.toUpperCase()}
          </div>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div className="loading-container">Loading pending leave requests...</div>
      ) : requests.length === 0 ? (
        <div className="table-card" style={{ padding: "64px", textAlign: "center" }}>
          <div style={{
            width: "64px",
            height: "64px",
            borderRadius: "50%",
            background: "rgba(16, 185, 129, 0.1)",
            color: "var(--emerald-500)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 16px",
          }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          </div>
          <h3 style={{ fontSize: "16px", fontWeight: "600", color: "var(--slate-200)", marginBottom: "4px" }}>All caught up!</h3>
          <p style={{ color: "var(--slate-500)", fontSize: "13px" }}>No pending leave requests require your approval.</p>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Leave Type</th>
                  <th>Dates</th>
                  <th>Days</th>
                  <th>Reason</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => {
                  const requestId = request.leave_request_id;
                  const isUpdating = actionState[requestId];
                  return (
                    <tr key={requestId}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                          <div style={{
                            width: "32px",
                            height: "32px",
                            borderRadius: "50%",
                            background: `${getInitialColor(request.employee_name)}18`,
                            border: `1px solid ${getInitialColor(request.employee_name)}30`,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: getInitialColor(request.employee_name),
                            fontSize: "11px",
                            fontWeight: "700",
                            flexShrink: 0,
                          }}>
                            {getInitials(request.employee_name)}
                          </div>
                          <div>
                            <div style={{ fontWeight: "600", color: "var(--slate-200)" }}>{request.employee_name}</div>
                            <div style={{ fontSize: "11px", color: "var(--slate-500)" }}>{request.employee_email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-neutral" style={{ background: "rgba(148, 163, 184, 0.05)" }}>
                          {request.department_name || "—"}
                        </span>
                      </td>
                      <td style={{ fontWeight: "500", color: "var(--slate-300)" }}>{request.leave_type_name}</td>
                      <td>
                        <div style={{ fontSize: "13px", color: "var(--slate-200)", display: "flex", alignItems: "center", gap: "6px" }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--slate-500)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                          {request.start_date}
                        </div>
                        <div style={{ fontSize: "11px", color: "var(--slate-500)", marginTop: "2px", paddingLeft: "18px" }}>to {request.end_date}</div>
                      </td>
                      <td>
                        <div style={{
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: "28px",
                          height: "28px",
                          borderRadius: "6px",
                          background: "var(--slate-800)",
                          border: "1px solid var(--slate-700)",
                          fontWeight: "700",
                          color: "var(--indigo-400)",
                          fontSize: "12px",
                        }}>
                          {request.requested_days}
                        </div>
                      </td>
                      <td style={{ maxWidth: "240px", color: "var(--slate-400)", fontSize: "13px", lineHeight: "1.4" }}>
                        {request.reason || <span style={{ fontStyle: "italic", color: "var(--slate-600)" }}>No reason provided.</span>}
                      </td>
                      <td>
                        <div className="actions-cell" style={{ justifyContent: "flex-end", gap: "8px" }}>
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => updateRequestStatus(requestId, "approved")}
                            className="btn btn-accent btn-sm"
                            style={{ padding: "6px 12px" }}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: "4px" }}><polyline points="20 6 9 17 4 12"/></svg>
                            {isUpdating ? "..." : "Approve"}
                          </button>
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => updateRequestStatus(requestId, "rejected")}
                            className="btn btn-danger btn-sm"
                            style={{ padding: "6px 12px" }}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: "4px" }}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                            {isUpdating ? "..." : "Reject"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
