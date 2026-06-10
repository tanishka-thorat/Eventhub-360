import { useEffect, useState } from "react";
import api from "../utils/api";

const isJSON = (str) => {
  try {
    const parsed = JSON.parse(str);
    if (parsed && typeof parsed === "object") return parsed;
  } catch (e) {
    return false;
  }
  return false;
};

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [expandedLog, setExpandedLog] = useState(null);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const response = await api.get("/audit");
      setLogs(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error(err);
      setError("Unable to load audit logs. You may not have administrative privileges.");
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (logId) => {
    if (expandedLog === logId) {
      setExpandedLog(null);
    } else {
      setExpandedLog(logId);
    }
  };

  const getActionBadgeClass = (action) => {
    const actionLower = action?.toLowerCase() || "";
    if (actionLower.includes("create") || actionLower.includes("insert")) return "badge-success";
    if (actionLower.includes("update") || actionLower.includes("modify")) return "badge-warning";
    if (actionLower.includes("delete") || actionLower.includes("remove")) return "badge-danger";
    return "badge-neutral";
  };

  const renderValue = (val) => {
    if (val === null || val === undefined) return <span style={{ fontStyle: "italic", color: "var(--slate-500)" }}>null</span>;
    const parsed = isJSON(val);
    if (parsed) {
      return (
        <pre className="audit-details-json" style={{ margin: 0, maxHeight: "200px" }}>
          {JSON.stringify(parsed, null, 2)}
        </pre>
      );
    }
    return <span style={{ color: "var(--slate-300)" }}>{String(val)}</span>;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>System Audit Trail</h2>
          <p>Immutable ledger of all data modifications and administrative actions.</p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button className="btn btn-secondary" onClick={fetchLogs}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
            Refresh Logs
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div className="loading-container">Loading system audit trail...</div>
      ) : logs.length === 0 ? (
        <div className="table-card" style={{ padding: "64px", textAlign: "center" }}>
          <div style={{
            width: "64px",
            height: "64px",
            borderRadius: "50%",
            background: "var(--slate-800)",
            color: "var(--slate-500)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 16px",
            border: "1px solid var(--slate-700)"
          }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
          </div>
          <h3 style={{ fontSize: "16px", fontWeight: "600", color: "var(--slate-200)", marginBottom: "4px" }}>No logs recorded</h3>
          <p style={{ color: "var(--slate-500)", fontSize: "13px" }}>System has not recorded any tracked actions yet.</p>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Action Type</th>
                  <th>Entity / Table</th>
                  <th>Record ID</th>
                  <th>User</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const isExpanded = expandedLog === log.id;
                  const hasDetails = log.old_values || log.new_values;

                  return (
                    <React.Fragment key={log.id}>
                      <tr 
                        style={{ cursor: hasDetails ? "pointer" : "default" }}
                        onClick={() => hasDetails && toggleExpand(log.id)}
                      >
                        <td>
                          <div style={{ fontSize: "12px", color: "var(--slate-300)" }}>
                            {new Date(log.created_at).toLocaleDateString()}
                          </div>
                          <div style={{ fontSize: "11px", color: "var(--slate-500)", fontFamily: "'JetBrains Mono', monospace" }}>
                            {new Date(log.created_at).toLocaleTimeString()}
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${getActionBadgeClass(log.action)}`}>
                            {log.action}
                          </span>
                        </td>
                        <td style={{ color: "var(--slate-300)", fontWeight: "500", textTransform: "capitalize" }}>
                          {log.table_name}
                        </td>
                        <td style={{ fontFamily: "'JetBrains Mono', monospace", color: "var(--slate-400)", fontSize: "12px" }}>
                          {log.record_id}
                        </td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <div style={{
                              width: "24px",
                              height: "24px",
                              borderRadius: "50%",
                              background: "var(--slate-700)",
                              color: "var(--white)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "10px",
                              fontWeight: "700",
                            }}>
                              {log.user_name ? log.user_name.charAt(0).toUpperCase() : "?"}
                            </div>
                            <span style={{ fontSize: "13px", color: "var(--slate-200)" }}>
                              {log.user_name || "System"}
                            </span>
                          </div>
                        </td>
                        <td>
                          {hasDetails ? (
                            <button className="btn btn-secondary btn-sm" style={{ padding: "4px 8px", background: "transparent", borderColor: "transparent" }}>
                              {isExpanded ? "Hide Details" : "View Details"}
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: "4px", transform: isExpanded ? "rotate(180deg)" : "none", transition: "var(--transition-fast)" }}>
                                <polyline points="6 9 12 15 18 9"/>
                              </svg>
                            </button>
                          ) : (
                            <span style={{ fontSize: "12px", color: "var(--slate-600)", fontStyle: "italic" }}>No details</span>
                          )}
                        </td>
                      </tr>

                      {isExpanded && hasDetails && (
                        <tr>
                          <td colSpan="6" style={{ padding: 0, borderBottom: "1px solid rgba(148, 163, 184, 0.05)" }}>
                            <div style={{ 
                              background: "rgba(15, 23, 42, 0.4)", 
                              padding: "24px", 
                              boxShadow: "inset 0 4px 6px -4px rgba(0, 0, 0, 0.2)"
                            }}>
                              <div className="audit-diff-flex">
                                {log.old_values && (
                                  <div className="audit-diff-pane" style={{ borderTop: "2px solid var(--rose-500)" }}>
                                    <h6>Previous State</h6>
                                    {renderValue(log.old_values)}
                                  </div>
                                )}
                                {log.new_values && (
                                  <div className="audit-diff-pane" style={{ borderTop: "2px solid var(--emerald-500)" }}>
                                    <h6>New State</h6>
                                    {renderValue(log.new_values)}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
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
