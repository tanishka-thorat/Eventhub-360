import React from "react";

export default function EmptyState({ icon, title, description, iconStyle }) {
  return (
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
        border: "1px solid var(--slate-700)",
        ...iconStyle,
      }}>
        {icon}
      </div>
      <h3 style={{ fontSize: "16px", fontWeight: "600", color: "var(--slate-200)", marginBottom: "4px" }}>{title}</h3>
      <p style={{ color: "var(--slate-500)", fontSize: "13px" }}>{description}</p>
    </div>
  );
}
