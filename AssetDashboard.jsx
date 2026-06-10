import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

export default function AssetDashboard() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState([]);
  const [recentAssignments, setRecentAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchSummary();
    fetchRecentAssignments();
  }, []);

  const fetchSummary = async () => {
    try {
      const response = await api.get("/assets/summary");
      setSummary(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Error fetching summary:", err);
      setError("Failed to load asset summary.");
    } finally {
      setLoading(false);
    }
  };

  const fetchRecentAssignments = async () => {
    try {
      const response = await api.get("/assets/assignments/active");
      const recent = Array.isArray(response.data) ? response.data.slice(0, 5) : [];
      setRecentAssignments(recent);
    } catch (err) {
      console.error("Error fetching assignments:", err);
    }
  };

  const getTotal = () => summary.reduce((sum, item) => sum + item.count, 0);
  const getAvailable = () => summary.find((s) => s.status === "available")?.count || 0;
  const getAssigned = () => summary.find((s) => s.status === "assigned")?.count || 0;
  const getDamaged = () => summary.find((s) => s.status === "damaged")?.count || 0;

  const getStatusBadgeClass = (status) => {
    const classes = {
      available: "badge-success",
      assigned: "badge-info",
      maintenance: "badge-warning",
      damaged: "badge-danger",
    };
    return classes[status] || "badge-neutral";
  };

  const getStatusColor = (status) => {
    const colors = {
      available: "var(--emerald-500)",
      assigned: "var(--sky-500)",
      maintenance: "var(--amber-500)",
      damaged: "var(--rose-500)",
    };
    return colors[status] || "var(--slate-500)";
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Asset Management Dashboard</h2>
          <p>Deploy and track corporate assets, monitors, laptops, and ID cards.</p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            onClick={() => navigate("/assets")}
            className="btn btn-secondary"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
            Inventory Registry
          </button>
          <button
            onClick={() => navigate("/assets/new")}
            className="btn btn-primary"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Add New Asset
          </button>
        </div>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {loading ? (
        <div className="loading-container">
          Loading asset analytical summaries...
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="stats-grid">
            <div className="stat-card">
              <h4>Total Hardware</h4>
              <div className="value">{getTotal()}</div>
              <p className="desc">Total pieces currently tracked</p>
            </div>
            <div className="stat-card accent-green">
              <h4>Available Hardware</h4>
              <div className="value">{getAvailable()}</div>
              <p className="desc">Ready for employee allocation</p>
            </div>
            <div className="stat-card accent-blue">
              <h4>Assigned Hardware</h4>
              <div className="value">{getAssigned()}</div>
              <p className="desc">Currently deployed to employees</p>
            </div>
            <div className="stat-card accent-rose">
              <h4>Damaged Hardware</h4>
              <div className="value">{getDamaged()}</div>
              <p className="desc">Requiring repairs or disposal</p>
            </div>
          </div>

          <div className="split-layout">
            {/* Status distribution bars */}
            <div className="info-pane">
              <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>
                Inventory Status Distribution
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "24px", marginTop: "24px" }}>
                {summary.length === 0 ? (
                  <p style={{ color: "var(--slate-500)", textAlign: "center", padding: "20px 0" }}>No asset status records available.</p>
                ) : (
                  summary.map((item) => {
                    const pct = getTotal() > 0 ? (item.count / getTotal()) * 100 : 0;
                    const color = getStatusColor(item.status);
                    return (
                      <div key={item.status}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                          <span className={`badge ${getStatusBadgeClass(item.status)}`} style={{ textTransform: "capitalize", fontSize: "10px" }}>
                            {item.status}
                          </span>
                          <span style={{ fontWeight: "600", fontSize: "13px", color: "var(--slate-300)" }}>
                            {item.count} items <span style={{ color: "var(--slate-500)", fontWeight: "400" }}>({Math.round(pct)}%)</span>
                          </span>
                        </div>
                        <div style={{ height: "6px", background: "var(--slate-700)", borderRadius: "10px", overflow: "hidden" }}>
                          <div
                            style={{ 
                              height: "100%", 
                              width: `${Math.max(pct, 2)}%`,
                              background: color,
                              borderRadius: "10px",
                              boxShadow: `0 0 10px ${color}60`,
                              transition: "width 1s ease-out"
                            }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Recent assignments log */}
            <div className="info-pane">
              <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                Recent Deployments
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "16px" }}>
                {recentAssignments.length === 0 ? (
                  <div style={{ 
                    border: "1px dashed var(--slate-700)", 
                    padding: "32px", 
                    textAlign: "center", 
                    borderRadius: "12px", 
                    color: "var(--slate-500)", 
                    fontSize: "13px" 
                  }}>
                    No active allocations found.
                  </div>
                ) : (
                  recentAssignments.map((assignment) => (
                    <div
                      key={assignment.id}
                      style={{ 
                        border: "1px solid var(--slate-700)", 
                        background: "var(--slate-800)",
                        padding: "16px", 
                        borderRadius: "12px", 
                        display: "flex", 
                        justifyContent: "space-between",
                        alignItems: "center",
                        transition: "var(--transition-fast)",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = "var(--slate-600)";
                        e.currentTarget.style.transform = "translateY(-2px)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = "var(--slate-700)";
                        e.currentTarget.style.transform = "translateY(0)";
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <div style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "8px",
                          background: "rgba(14, 165, 233, 0.1)",
                          color: "var(--sky-500)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                        </div>
                        <div>
                          <h6 style={{ fontSize: "13px", fontWeight: "600", color: "var(--slate-200)" }}>
                            {assignment.asset_name}
                          </h6>
                          <p style={{ fontSize: "12px", color: "var(--slate-400)", marginTop: "2px" }}>
                            Assigned to: <span style={{ color: "var(--slate-300)" }}>{assignment.employee_name}</span>
                          </p>
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <span style={{ 
                          fontSize: "10px", 
                          color: "var(--slate-400)", 
                          background: "var(--slate-900)",
                          padding: "4px 8px",
                          borderRadius: "var(--radius-full)",
                          border: "1px solid var(--slate-700)"
                        }}>
                          {new Date(assignment.assigned_date).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
