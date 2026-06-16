export function getInitials(name) {
  if (!name) return "?";
  return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
}

export function getInitialColor(name) {
  const colors = ["var(--indigo-500)", "var(--emerald-500)", "var(--amber-500)", "var(--rose-500)", "var(--sky-500)"];
  let hash = 0;
  for (let i = 0; i < (name || "").length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

export function getStatusBadgeClass(status) {
  const classes = {
    available: "badge-success",
    assigned: "badge-info",
    maintenance: "badge-warning",
    damaged: "badge-danger",
    disposed: "badge-neutral",
  };
  return classes[status] || "badge-neutral";
}
