import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../utils/api";

export default function AssetDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [asset, setAsset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAssetDetails();
  }, [id]);

  const fetchAssetDetails = async () => {
    try {
      const response = await api.get(`/assets/${id}`);
      setAsset(response.data);
    } catch (err) {
      console.error(err);
      setError("Failed to load asset details.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm("Are you sure you want to delete this asset?")) {
      try {
        await api.delete(`/assets/${id}`);
        navigate("/assets");
      } catch (err) {
        console.error(err);
        alert("Failed to delete asset. Ensure it is not currently assigned.");
      }
    }
  };

  if (loading) return <div className="loading-container">Loading asset specifications...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!asset) return <div className="error-message">Asset not found.</div>;

  const specs = typeof asset.specifications === "string" 
    ? JSON.parse(asset.specifications || "{}") 
    : (asset.specifications || {});

  const getStatusBadgeClass = (status) => {
    const classes = {
      available: "badge-success",
      assigned: "badge-info",
      maintenance: "badge-warning",
      damaged: "badge-danger",
      disposed: "badge-neutral",
    };
    return classes[status] || "badge-neutral";
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
            <h2>{asset.name}</h2>
            <span className={`badge ${getStatusBadgeClass(asset.status)}`}>
              {asset.status}
            </span>
          </div>
          <p>Detailed view of asset specifications and allocation history.</p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button className="btn btn-secondary" onClick={() => navigate("/assets")}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            Back to Registry
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(`/assets/edit/${asset.id}`)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            Edit
          </button>
          <button className="btn btn-danger" onClick={handleDelete}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            Delete
          </button>
        </div>
      </div>

      <div className="split-layout">
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Identity & Core info panel */}
          <div className="info-pane">
            <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
              Asset Identity
            </h3>
            <div className="info-grid">
              <div className="info-item">
                <label>Asset ID</label>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", color: "var(--indigo-400)" }}>{asset.asset_id}</span>
              </div>
              <div className="info-item">
                <label>Serial Number</label>
                <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{asset.serial_number || "N/A"}</span>
              </div>
              <div className="info-item">
                <label>Category</label>
                <span>{asset.category_name}</span>
              </div>
              <div className="info-item">
                <label>Location</label>
                <span>{asset.location || "N/A"}</span>
              </div>
              <div className="info-item">
                <label>Purchase Date</label>
                <span>{asset.purchase_date ? new Date(asset.purchase_date).toLocaleDateString() : "N/A"}</span>
              </div>
              <div className="info-item">
                <label>Purchase Cost</label>
                <span>{asset.purchase_cost ? `$${Number(asset.purchase_cost).toFixed(2)}` : "N/A"}</span>
              </div>
            </div>
          </div>

          {/* Technical Specifications */}
          <div className="info-pane">
            <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="16" height="16" rx="2" ry="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>
              Hardware Specifications
            </h3>
            {Object.keys(specs).length === 0 ? (
              <p style={{ color: "var(--slate-500)", fontSize: "13px" }}>No specifications have been logged for this hardware.</p>
            ) : (
              <div className="info-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" }}>
                {Object.entries(specs).map(([key, value]) => (
                  <div key={key} className="info-item" style={{ 
                    background: "rgba(15, 23, 42, 0.4)", 
                    padding: "12px 16px", 
                    borderRadius: "8px",
                    border: "1px solid var(--slate-800)"
                  }}>
                    <label style={{ textTransform: "capitalize" }}>{key.replace(/_/g, " ")}</label>
                    <span style={{ marginTop: "4px" }}>{value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          {/* Assignment Status Panel */}
          <div className="info-pane" style={{ borderTop: "4px solid var(--indigo-500)" }}>
            <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
              Allocation Status
            </h3>
            
            {asset.status === "assigned" ? (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "20px" }}>
                  <div style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "50%",
                    background: "var(--indigo-500)",
                    color: "white",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "18px",
                    fontWeight: "700",
                    boxShadow: "0 4px 12px rgba(99, 102, 241, 0.3)"
                  }}>
                    {asset.employee_name ? asset.employee_name.charAt(0).toUpperCase() : "U"}
                  </div>
                  <div>
                    <div style={{ fontSize: "16px", fontWeight: "600", color: "var(--slate-100)" }}>{asset.employee_name || "Unknown User"}</div>
                    <div style={{ fontSize: "13px", color: "var(--slate-400)" }}>Currently Assigned</div>
                  </div>
                </div>
                
                <button 
                  className="btn btn-primary" 
                  style={{ width: "100%", justifyContent: "center" }}
                  onClick={() => navigate("/assets/return", { state: { asset } })}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/></svg>
                  Process Asset Return
                </button>
              </div>
            ) : asset.status === "available" ? (
              <div style={{ textAlign: "center", padding: "16px 0" }}>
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
                <h4 style={{ fontSize: "15px", color: "var(--slate-200)", marginBottom: "16px" }}>Asset is ready for deployment</h4>
                <button 
                  className="btn btn-accent" 
                  style={{ width: "100%", justifyContent: "center" }}
                  onClick={() => navigate("/assets/assign", { state: { asset } })}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
                  Assign to Employee
                </button>
              </div>
            ) : (
              <div style={{ 
                background: "var(--slate-800)", 
                border: "1px solid var(--slate-700)", 
                padding: "20px", 
                borderRadius: "8px",
                textAlign: "center"
              }}>
                <p style={{ color: "var(--slate-400)", fontSize: "13px", lineHeight: "1.5" }}>
                  This asset is currently marked as <strong style={{ color: "var(--slate-200)" }}>{asset.status}</strong> and cannot be assigned. Update its status to available before deployment.
                </p>
                <button 
                  className="btn btn-secondary" 
                  style={{ width: "100%", justifyContent: "center", marginTop: "16px" }}
                  onClick={() => navigate(`/assets/edit/${asset.id}`)}
                >
                  Update Asset Status
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
