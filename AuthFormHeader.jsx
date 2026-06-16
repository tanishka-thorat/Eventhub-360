import React from "react";

export default function AuthFormHeader({ icon, subtitle }) {
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      gap: "10px",
      marginBottom: "24px",
    }}>
      <div style={{
        width: "40px",
        height: "40px",
        borderRadius: "12px",
        background: "linear-gradient(135deg, var(--indigo-500), var(--indigo-400))",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 4px 12px rgba(99, 102, 241, 0.3)",
      }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--slate-100)", letterSpacing: "-0.3px" }}>EMS Premium</div>
        <div style={{ fontSize: "10px", fontWeight: "500", color: "var(--slate-600)", textTransform: "uppercase", letterSpacing: "1px" }}>{subtitle}</div>
      </div>
    </div>
  );
}
