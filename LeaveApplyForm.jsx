import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

const calculateRequestedDays = (startDate, endDate) => {
  if (!startDate || !endDate) return 0;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (end < start) return 0;
  const diff = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
  return diff;
};

export default function LeaveApplyForm() {
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [balanceRows, setBalanceRows] = useState([]);
  const [selectedType, setSelectedType] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [submitMessage, setSubmitMessage] = useState(null);
  const [submitStatus, setSubmitStatus] = useState("idle");
  const navigate = useNavigate();

  const requestedDays = calculateRequestedDays(startDate, endDate);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setFetchError("");
      const [typesResponse, balanceResponse] = await Promise.all([
        api.get("/leaves/types"),
        api.get("/leaves/balance"),
      ]);

      setLeaveTypes(Array.isArray(typesResponse.data) ? typesResponse.data : []);
      setBalanceRows(Array.isArray(balanceResponse.data) ? balanceResponse.data : []);

      if (Array.isArray(typesResponse.data) && typesResponse.data.length > 0) {
        setSelectedType(typesResponse.data[0].id);
      }
    } catch (error) {
      console.error(error);
      const defaultTypes = [
        { id: 1, name: "Sick Leave" },
        { id: 2, name: "Casual Leave" },
        { id: 3, name: "Earned Leave" },
      ];
      setLeaveTypes(defaultTypes);
      setSelectedType(defaultTypes[0].id);
      setFetchError("Using offline mock leave types. Server endpoints failed.");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitMessage(null);
    setSubmitStatus("idle");

    if (!selectedType || !startDate || !endDate) {
      setSubmitStatus("error");
      setSubmitMessage("Please select leave type, start date, and end date.");
      return;
    }

    if (requestedDays <= 0) {
      setSubmitStatus("error");
      setSubmitMessage("End date must be the same day or after the start date.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        leave_type_id: selectedType,
        start_date: startDate,
        end_date: endDate,
        requested_days: requestedDays,
        reason: reason.trim() || null,
      };

      const response = await api.post("/leaves/apply", payload);

      setSubmitStatus("success");
      setSubmitMessage(
        response.data?.message || "Your leave request was submitted successfully."
      );
      setReason("");
      setStartDate("");
      setEndDate("");

      // Reload balances after successful submission
      const balanceResponse = await api.get("/leaves/balance");
      setBalanceRows(balanceResponse.data || []);
    } catch (error) {
      console.error(error);
      setSubmitStatus("error");
      setSubmitMessage(
        error.response?.data?.message ||
          "Unable to submit leave request. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Apply for Leave</h2>
          <p>Submit a new leave request and review your available balances.</p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button className="btn btn-secondary" onClick={() => navigate("/dashboard")}>
            Dashboard
          </button>
          <button className="btn btn-secondary" onClick={() => navigate("/leave-approval")}>
            View Portal
          </button>
          <div className="btn btn-accent" style={{ cursor: "default", animation: requestedDays > 0 ? "pulse-glow 2s infinite" : "none" }}>
            {requestedDays > 0 ? `${requestedDays} days selected` : "Select dates"}
          </div>
        </div>
      </div>

      <div className="split-layout">
        {/* Leave application form */}
        <div className="form-card" style={{ maxWidth: "100%" }}>
          <h3 style={{ fontSize: "16px", fontWeight: "600", marginBottom: "16px", color: "var(--slate-100)", display: "flex", alignItems: "center", gap: "8px" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
            Leave Request Details
          </h3>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <label>Leave Type</label>
              <select
                value={selectedType}
                onChange={(event) => setSelectedType(event.target.value)}
              >
                {leaveTypes.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-grid">
              <div className="form-row">
                <label>Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                />
              </div>
              <div className="form-row">
                <label>End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                />
              </div>
            </div>

            <div className="form-row">
              <label>Reason / Comments</label>
              <textarea
                rows="4"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Describe why you're requesting this leave..."
              />
            </div>

            {fetchError && <div className="error-message" style={{ margin: "10px 0" }}>{fetchError}</div>}
            
            {submitMessage && (
              <div
                className={submitStatus === "success" ? "success-message" : "error-message"}
                style={{ margin: "10px 0" }}
              >
                {submitMessage}
              </div>
            )}

            <div className="form-actions" style={{ marginTop: "16px" }}>
              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary"
                style={{ width: "100%" }}
              >
                {loading ? "Submitting request..." : "Submit Leave Request"}
              </button>
            </div>
          </form>
        </div>

        {/* Leave balance side panel */}
        <div className="info-pane">
          <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            Leave Balance Management
          </h3>
          <p style={{ fontSize: "12px", color: "var(--slate-500)", marginBottom: "16px" }}>
            Available balances for the current calendar year.
          </p>

          <div className="balance-grid">
            {balanceRows.length === 0 ? (
              <div className="balance-card text-center" style={{ color: "var(--slate-500)", fontSize: "13px" }}>
                No leave balance records found. Contact HR to initialize.
              </div>
            ) : (
              balanceRows.map((balance) => {
                const percentage = balance.entitlement_days > 0 
                  ? ((balance.entitlement_days - balance.used_days) / balance.entitlement_days) * 100 
                  : 0;
                  
                return (
                  <div key={balance.leave_type_id} className="balance-card">
                    <div className="balance-card-header">
                      <h5>{balance.leave_type_name}</h5>
                      <span className={percentage < 20 ? "badge badge-danger" : percentage < 50 ? "badge badge-warning" : "badge badge-success"}>
                        {balance.remaining_days} days left
                      </span>
                    </div>
                    
                    <div style={{ height: "6px", background: "var(--slate-700)", borderRadius: "10px", overflow: "hidden", marginBottom: "12px" }}>
                      <div
                        style={{ 
                          height: "100%", 
                          width: `${Math.max(percentage, 2)}%`,
                          background: percentage < 20 ? "var(--rose-500)" : percentage < 50 ? "var(--amber-500)" : "var(--emerald-500)",
                          borderRadius: "10px",
                          transition: "width 1s ease-out"
                        }}
                      />
                    </div>

                    <div className="balance-card-details">
                      <span>Used: <strong>{balance.used_days}</strong></span>
                      <span>Total entitlement: <strong>{balance.entitlement_days}</strong></span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
