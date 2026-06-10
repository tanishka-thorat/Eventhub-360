import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

export default function AssetList() {
  const [assets, setAssets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalAssets, setTotalAssets] = useState(0);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const navigate = useNavigate();
  const itemsPerPage = 15;

  useEffect(() => {
    fetchCategories();
    fetchAssets();
  }, [page, filterStatus, filterCategory]);

  const fetchCategories = async () => {
    try {
      const response = await api.get("/assets/categories");
      setCategories(response.data || []);
    } catch (err) {
      console.error("Failed to fetch categories:", err);
    }
  };

  const fetchAssets = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page,
        limit: itemsPerPage,
        ...(filterStatus && { status: filterStatus }),
        ...(filterCategory && { category_id: filterCategory }),
      });
      const response = await api.get(`/assets?${params}`);
      setAssets(response.data.data || []);
      setTotalAssets(response.data.total || 0);
    } catch (err) {
      console.error("Error fetching assets:", err);
      setError(err.response?.data?.message || "Failed to load assets.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (assetId) => {
    try {
      await api.delete(`/assets/${assetId}`);
      setDeleteConfirm(null);
      setAssets((prev) => prev.filter((asset) => asset.id !== assetId));
    } catch (err) {
      console.error("Delete error:", err);
      setError(err.response?.data?.message || "Failed to delete asset.");
    }
  };

  const handleAssignClick = (asset) => {
    navigate("/assets/assign", { state: { asset } });
  };

  const handleReturnClick = (asset) => {
    navigate("/assets/return", { state: { asset } });
  };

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

  const totalPages = Math.ceil(totalAssets / itemsPerPage);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Asset Inventory Registry</h2>
          <p>Inspect, update, and deploy physical office hardware resources.</p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            onClick={() => navigate("/assets/dashboard")}
            className="btn btn-secondary"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>
            Analytics Overview
          </button>
          <button
            onClick={() => navigate("/assets/new")}
            className="btn btn-primary"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Register New Asset
          </button>
        </div>
      </div>

      {/* Filters Area */}
      <div className="table-card" style={{ padding: "20px", marginBottom: "20px", marginTop: 0 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 120px", gap: "16px", alignItems: "flex-end" }}>
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label>Filter Status</label>
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="available">Available</option>
              <option value="assigned">Assigned</option>
              <option value="maintenance">Maintenance</option>
              <option value="damaged">Damaged</option>
              <option value="disposed">Disposed</option>
            </select>
          </div>
          
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label>Filter Category</label>
            <select
              value={filterCategory}
              onChange={(e) => {
                setFilterCategory(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => {
              setFilterStatus("");
              setFilterCategory("");
              setPage(1);
            }}
            className="btn btn-secondary"
            style={{ width: "100%", height: "42px" }}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {loading ? (
        <div className="loading-container">Loading asset listings...</div>
      ) : assets.length === 0 ? (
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
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </div>
          <h3 style={{ fontSize: "16px", fontWeight: "600", color: "var(--slate-200)", marginBottom: "4px" }}>No assets found</h3>
          <p style={{ color: "var(--slate-500)", fontSize: "13px" }}>Try adjusting your filters or register a new asset.</p>
        </div>
      ) : (
        <>
          <div className="table-card">
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Asset ID</th>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Serial Number</th>
                    <th>Status</th>
                    <th>Location</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map((asset) => (
                    <tr key={asset.id}>
                      <td style={{ fontWeight: "700", color: "var(--slate-200)", fontFamily: "'JetBrains Mono', monospace", fontSize: "12px", letterSpacing: "0.5px" }}>{asset.asset_id}</td>
                      <td style={{ fontWeight: "600", color: "var(--slate-100)" }}>{asset.name}</td>
                      <td style={{ color: "var(--slate-400)" }}>{asset.category_name}</td>
                      <td style={{ color: "var(--slate-500)", fontSize: "12px", fontFamily: "'JetBrains Mono', monospace" }}>{asset.serial_number || "—"}</td>
                      <td>
                        <span className={`badge ${getStatusBadgeClass(asset.status)}`}>
                          {asset.status}
                        </span>
                      </td>
                      <td style={{ color: "var(--slate-400)", fontSize: "13px" }}>{asset.location || "—"}</td>
                      <td>
                        <div className="actions-cell" style={{ justifyContent: "flex-end" }}>
                          <button
                            onClick={() => navigate(`/assets/${asset.id}`)}
                            className="btn btn-secondary btn-sm"
                          >
                            Details
                          </button>
                          {asset.status === "available" && (
                            <button
                              onClick={() => handleAssignClick(asset)}
                              className="btn btn-accent btn-sm"
                            >
                              Assign
                            </button>
                          )}
                          {asset.status === "assigned" && (
                            <button
                              onClick={() => handleReturnClick(asset)}
                              className="btn btn-primary btn-sm"
                            >
                              Return
                            </button>
                          )}
                          <button
                            onClick={() => setDeleteConfirm(asset.id)}
                            className="btn btn-danger btn-sm"
                            style={{ padding: "6px 10px" }}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination controls */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "20px", padding: "0 4px" }}>
            <span style={{ fontSize: "13px", color: "var(--slate-500)", fontWeight: "500" }}>
              Showing <span style={{ color: "var(--slate-300)" }}>{(page - 1) * itemsPerPage + 1}</span> to <span style={{ color: "var(--slate-300)" }}>{Math.min(page * itemsPerPage, totalAssets)}</span> of <span style={{ color: "var(--slate-300)" }}>{totalAssets}</span> assets
            </span>
            <div style={{ display: "flex", gap: "6px" }}>
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn btn-secondary btn-sm"
                style={{ padding: "6px 12px" }}
              >
                Previous
              </button>
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i + 1}
                  onClick={() => setPage(i + 1)}
                  className={`btn btn-sm ${page === i + 1 ? "btn-primary" : "btn-secondary"}`}
                  style={{ width: "32px", height: "32px", padding: 0, display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                  {i + 1}
                </button>
              ))}
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn btn-secondary btn-sm"
                style={{ padding: "6px 12px" }}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(10, 15, 26, 0.7)", backdropFilter: "blur(4px)", zIndex: 1000, display: "flex", justifyContent: "center", alignItems: "center", animation: "fadeIn 0.2s ease-out" }}>
          <div className="form-card" style={{ maxWidth: "380px", textAlign: "center", padding: "40px" }}>
            <div style={{
              width: "48px",
              height: "48px",
              borderRadius: "50%",
              background: "rgba(244, 63, 94, 0.1)",
              color: "var(--rose-500)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 16px",
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            </div>
            <h3 style={{ fontSize: "18px", fontWeight: "700", color: "var(--slate-100)", marginBottom: "8px" }}>Delete Asset?</h3>
            <p style={{ color: "var(--slate-400)", fontSize: "14px", lineHeight: "1.5", marginBottom: "28px" }}>
              Are you sure you want to delete this asset from the registry? This operation is permanent and cannot be undone.
            </p>
            <div style={{ display: "flex", gap: "12px" }}>
              <button className="btn btn-secondary" style={{ flex: 1, justifyContent: "center" }} onClick={() => setDeleteConfirm(null)}>
                Cancel
              </button>
              <button className="btn btn-danger" style={{ flex: 1, justifyContent: "center" }} onClick={() => handleDelete(deleteConfirm)}>
                Delete Asset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
