import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../utils/api";

export default function AssetAssign() {
  const location = useLocation();
  const navigate = useNavigate();
  const [asset, setAsset] = useState(location.state?.asset || null);
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [assignmentNotes, setAssignmentNotes] = useState("");
  const [loading, setLoading] = useState(!asset);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!asset) {
      navigate("/assets");
      return;
    }

    const fetchEmployees = async () => {
      try {
        const response = await api.get("/employees");
        setEmployees(Array.isArray(response.data) ? response.data : []);
      } catch (err) {
        console.error(err);
        setError("Failed to load employee list for assignment.");
      } finally {
        setLoading(false);
      }
    };
    fetchEmployees();
  }, [asset, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEmployee) {
      setError("Please select an employee.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await api.post("/assets/assign", {
        asset_id: asset.id,
        employee_id: selectedEmployee,
        notes: assignmentNotes,
      });
      navigate(`/assets/${asset.id}`);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to assign asset.");
      setSaving(false);
    }
  };

  if (loading) return <div className="loading-container">Preparing assignment workflow...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Deploy Hardware Asset</h2>
          <p>Assign this available hardware to an employee.</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate("/assets")}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Cancel Deployment
        </button>
      </div>

      <div className="split-layout">
        {/* Asset Info Card */}
        <div className="info-pane" style={{ borderTop: "4px solid var(--emerald-500)", height: "fit-content" }}>
          <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
            Target Hardware
          </h3>
          
          <div style={{ textAlign: "center", margin: "24px 0" }}>
            <div style={{ fontSize: "11px", fontWeight: "600", color: "var(--indigo-400)", fontFamily: "'JetBrains Mono', monospace", marginBottom: "8px" }}>
              {asset.asset_id}
            </div>
            <div style={{ fontSize: "20px", fontWeight: "700", color: "var(--slate-100)", marginBottom: "4px" }}>
              {asset.name}
            </div>
            <div style={{ fontSize: "13px", color: "var(--slate-500)" }}>
              {asset.category_name}
            </div>
          </div>

          <div className="info-grid" style={{ gridTemplateColumns: "1fr", gap: "12px" }}>
            <div className="info-item" style={{ background: "var(--slate-800)", padding: "12px", borderRadius: "8px", border: "1px solid var(--slate-700)" }}>
              <label>Serial Number</label>
              <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{asset.serial_number || "N/A"}</span>
            </div>
            <div className="info-item" style={{ background: "var(--slate-800)", padding: "12px", borderRadius: "8px", border: "1px solid var(--slate-700)" }}>
              <label>Current Location</label>
              <span>{asset.location || "N/A"}</span>
            </div>
          </div>
        </div>

        {/* Assignment Form */}
        <div className="form-card" style={{ maxWidth: "100%" }}>
          <h3 style={{ fontSize: "16px", fontWeight: "600", color: "var(--slate-100)", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
            Deployment Details
          </h3>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <label>Assignee (Employee)*</label>
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                required
                style={{ padding: "14px" }}
              >
                <option value="">Search or select an employee...</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.email}) - {emp.department_name || "No Dept"}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <label>Deployment Notes / Policy Acceptance Link</label>
              <textarea
                value={assignmentNotes}
                onChange={(e) => setAssignmentNotes(e.target.value)}
                placeholder="Add any specific notes about this assignment, accessories included, or condition upon deployment..."
                rows={4}
              />
            </div>

            <div className="form-actions" style={{ marginTop: "32px" }}>
              <button
                type="submit"
                className="btn btn-accent"
                disabled={saving}
                style={{ width: "100%", justifyContent: "center", padding: "14px", fontSize: "14px" }}
              >
                {saving ? "Deploying Asset..." : "Confirm Deployment"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
