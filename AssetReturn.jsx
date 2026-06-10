import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../utils/api";

const returnConditions = [
  { value: "excellent", label: "Excellent", desc: "No visible wear, perfect working condition", color: "var(--emerald-500)", bg: "var(--emerald-bg)" },
  { value: "good", label: "Good", desc: "Minor cosmetic wear, fully functional", color: "var(--sky-500)", bg: "var(--sky-bg)" },
  { value: "fair", label: "Fair", desc: "Significant wear, but operational", color: "var(--amber-500)", bg: "var(--amber-bg)" },
  { value: "damaged", label: "Damaged", desc: "Broken, requires repair or disposal", color: "var(--rose-500)", bg: "var(--rose-bg)" },
];

export default function AssetReturn() {
  const location = useLocation();
  const navigate = useNavigate();
  const [asset, setAsset] = useState(location.state?.asset || null);
  const [returnCondition, setReturnCondition] = useState("good");
  const [returnNotes, setReturnNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!asset) {
      navigate("/assets");
    }
  }, [asset, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      await api.post("/assets/return", {
        asset_id: asset.id,
        return_condition: returnCondition,
        notes: returnNotes,
      });
      navigate(`/assets/${asset.id}`);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to process asset return.");
      setSaving(false);
    }
  };

  if (!asset) return null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Process Asset Return</h2>
          <p>Log a returned corporate asset and assess its condition.</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Cancel Return
        </button>
      </div>

      <div className="split-layout">
        {/* Asset Info */}
        <div className="info-pane" style={{ borderTop: "4px solid var(--sky-500)", height: "fit-content" }}>
          <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>
            Return Overview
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

          <div style={{ background: "var(--slate-800)", padding: "16px", borderRadius: "12px", border: "1px solid var(--slate-700)" }}>
            <div style={{ fontSize: "11px", color: "var(--slate-500)", textTransform: "uppercase", fontWeight: "600", marginBottom: "8px" }}>Currently Assigned To</div>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{
                width: "36px",
                height: "36px",
                borderRadius: "50%",
                background: "var(--indigo-500)",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "14px",
                fontWeight: "700",
              }}>
                {asset.employee_name ? asset.employee_name.charAt(0).toUpperCase() : "U"}
              </div>
              <div style={{ fontWeight: "600", color: "var(--slate-200)" }}>
                {asset.employee_name || "Unknown User"}
              </div>
            </div>
          </div>
        </div>

        {/* Return Form */}
        <div className="form-card" style={{ maxWidth: "100%" }}>
          <h3 style={{ fontSize: "16px", fontWeight: "600", color: "var(--slate-100)", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
            Assessment & Inspection
          </h3>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: "24px" }}>
              <label style={{
                display: "block",
                fontSize: "12px",
                fontWeight: "600",
                color: "var(--slate-400)",
                textTransform: "uppercase",
                letterSpacing: "0.3px",
                marginBottom: "12px",
              }}>
                Return Condition Assessment*
              </label>
              
              <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "10px" }}>
                {returnConditions.map((cond) => (
                  <div
                    key={cond.value}
                    onClick={() => setReturnCondition(cond.value)}
                    style={{
                      padding: "16px",
                      borderRadius: "10px",
                      border: returnCondition === cond.value
                        ? `1px solid ${cond.color}`
                        : "1px solid var(--slate-700)",
                      background: returnCondition === cond.value
                        ? cond.bg
                        : "var(--slate-800)",
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                      display: "flex",
                      alignItems: "center",
                      gap: "16px",
                    }}
                  >
                    <div style={{
                      width: "20px",
                      height: "20px",
                      borderRadius: "50%",
                      border: returnCondition === cond.value ? `5px solid ${cond.color}` : "2px solid var(--slate-600)",
                      background: "transparent",
                      flexShrink: 0,
                      transition: "var(--transition-fast)"
                    }} />
                    <div>
                      <div style={{
                        fontSize: "14px",
                        fontWeight: "600",
                        color: returnCondition === cond.value ? cond.color : "var(--slate-200)",
                      }}>
                        {cond.label}
                      </div>
                      <div style={{
                        fontSize: "12px",
                        color: "var(--slate-500)",
                        marginTop: "2px",
                      }}>
                        {cond.desc}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-row">
              <label>Inspection Notes / Damages</label>
              <textarea
                value={returnNotes}
                onChange={(e) => setReturnNotes(e.target.value)}
                placeholder="Log any missing accessories, dents, scratches, or required repairs..."
                rows={4}
              />
            </div>

            <div className="form-actions" style={{ marginTop: "32px" }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
                style={{ width: "100%", justifyContent: "center", padding: "14px", fontSize: "14px" }}
              >
                {saving ? "Processing..." : "Complete Return"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
