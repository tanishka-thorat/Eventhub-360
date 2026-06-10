import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../utils/api";

export default function AssetForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [specKeys, setSpecKeys] = useState([{ key: "", value: "" }]);

  const [formData, setFormData] = useState({
    name: "",
    category_id: "",
    serial_number: "",
    status: "available",
    location: "",
    purchase_date: "",
    purchase_cost: "",
  });

  useEffect(() => {
    const initForm = async () => {
      try {
        const catRes = await api.get("/assets/categories");
        setCategories(catRes.data || []);

        if (isEdit) {
          const assetRes = await api.get(`/assets/${id}`);
          const asset = assetRes.data;

          setFormData({
            name: asset.name || "",
            category_id: asset.category_id || "",
            serial_number: asset.serial_number || "",
            status: asset.status || "available",
            location: asset.location || "",
            purchase_date: asset.purchase_date
              ? new Date(asset.purchase_date).toISOString().split("T")[0]
              : "",
            purchase_cost: asset.purchase_cost || "",
          });

          if (asset.specifications) {
            try {
              const parsed = typeof asset.specifications === "string" 
                ? JSON.parse(asset.specifications) 
                : asset.specifications;
              const entries = Object.entries(parsed).map(([key, value]) => ({ key, value }));
              if (entries.length > 0) setSpecKeys(entries);
            } catch (e) {
              console.error("Failed to parse specifications", e);
            }
          }
        }
      } catch (err) {
        console.error(err);
        setError("Failed to load necessary data.");
      } finally {
        setLoading(false);
      }
    };
    initForm();
  }, [id, isEdit]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSpecChange = (index, field, value) => {
    const newSpecs = [...specKeys];
    newSpecs[index][field] = value;
    setSpecKeys(newSpecs);
  };

  const addSpecRow = () => setSpecKeys([...specKeys, { key: "", value: "" }]);
  const removeSpecRow = (index) => setSpecKeys(specKeys.filter((_, i) => i !== index));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);

    const specificationsObj = specKeys.reduce((acc, curr) => {
      if (curr.key && curr.value) acc[curr.key] = curr.value;
      return acc;
    }, {});

    const payload = {
      ...formData,
      purchase_cost: formData.purchase_cost ? parseFloat(formData.purchase_cost) : null,
      specifications: JSON.stringify(specificationsObj),
    };

    try {
      if (isEdit) {
        await api.put(`/assets/${id}`, payload);
      } else {
        await api.post("/assets", payload);
      }
      navigate("/assets");
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to save asset.");
      setSaving(false);
    }
  };

  if (loading) return <div className="loading-container">Loading form data...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>{isEdit ? "Edit Asset Registration" : "Register New Asset"}</h2>
          <p>{isEdit ? "Update hardware specifications and status." : "Add a new piece of hardware to the corporate registry."}</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate("/assets")}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Cancel Registration
        </button>
      </div>

      <div className="form-card">
        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          {/* Section: Basic Info */}
          <div style={{ marginBottom: "8px" }}>
            <div style={{ fontSize: "13px", fontWeight: "600", color: "var(--slate-400)", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
              Core Hardware Details
            </div>
          </div>
          
          <div className="form-grid">
            <div className="form-row">
              <label>Asset Name / Model*</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
                placeholder="e.g. MacBook Pro 16 M2 Max"
              />
            </div>
            
            <div className="form-row">
              <label>Asset Category*</label>
              <select
                name="category_id"
                value={formData.category_id}
                onChange={handleInputChange}
                required
              >
                <option value="">Select a category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="form-row">
              <label>Serial / Service Tag Number</label>
              <input
                type="text"
                name="serial_number"
                value={formData.serial_number}
                onChange={handleInputChange}
                placeholder="e.g. C02XABCD1234"
              />
            </div>
            
            <div className="form-row">
              <label>Current Location</label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                placeholder="e.g. NY HQ - IT Room"
              />
            </div>
          </div>

          {/* Section: Status & Financials */}
          <div style={{ borderTop: "1px solid var(--slate-700)", marginTop: "8px", paddingTop: "24px", marginBottom: "8px" }}>
            <div style={{ fontSize: "13px", fontWeight: "600", color: "var(--slate-400)", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
              Lifecycle & Financials
            </div>
          </div>

          <div className="form-grid">
            <div className="form-row">
              <label>Operational Status*</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                required
                disabled={isEdit && formData.status === "assigned"}
              >
                <option value="available">Available for Assignment</option>
                <option value="assigned" disabled>Assigned (Updates via Assignment/Return flow)</option>
                <option value="maintenance">In Maintenance</option>
                <option value="damaged">Damaged / Broken</option>
                <option value="disposed">Disposed / Retired</option>
              </select>
            </div>

            <div className="form-row">
              <label>Purchase Date</label>
              <input
                type="date"
                name="purchase_date"
                value={formData.purchase_date}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-row">
              <label>Purchase Cost (USD)</label>
              <input
                type="number"
                step="0.01"
                name="purchase_cost"
                value={formData.purchase_cost}
                onChange={handleInputChange}
                placeholder="2499.00"
              />
            </div>
          </div>

          {/* Section: Custom Specifications */}
          <div style={{ borderTop: "1px solid var(--slate-700)", marginTop: "8px", paddingTop: "24px", marginBottom: "8px" }}>
            <div style={{ fontSize: "13px", fontWeight: "600", color: "var(--slate-400)", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
              Technical Specifications (Optional)
            </div>
          </div>

          <div style={{ background: "var(--slate-800)", padding: "20px", borderRadius: "12px", border: "1px solid var(--slate-700)", marginBottom: "24px" }}>
            {specKeys.map((spec, index) => (
              <div key={index} style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: "12px", alignItems: "flex-end", marginBottom: "12px" }}>
                <div className="form-row" style={{ marginBottom: 0 }}>
                  {index === 0 && <label>Specification Attribute</label>}
                  <input
                    type="text"
                    placeholder="e.g. RAM, Storage, CPU"
                    value={spec.key}
                    onChange={(e) => handleSpecChange(index, "key", e.target.value)}
                  />
                </div>
                <div className="form-row" style={{ marginBottom: 0 }}>
                  {index === 0 && <label>Value</label>}
                  <input
                    type="text"
                    placeholder="e.g. 32GB, 1TB SSD, M2 Max"
                    value={spec.value}
                    onChange={(e) => handleSpecChange(index, "value", e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ height: "42px", padding: "0 14px", color: "var(--rose-400)", borderColor: "var(--slate-700)" }}
                  onClick={() => removeSpecRow(index)}
                  disabled={specKeys.length === 1 && !spec.key && !spec.value}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ marginTop: "8px" }}
              onClick={addSpecRow}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Add another specification
            </button>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate("/assets")}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : (isEdit ? "Update Asset" : "Register Hardware")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
