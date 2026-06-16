import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";

const SAMPLE_WEDDINGS = [
  {
    id: 1,
    name: "The Grand Rosewood Affair",
    bride: "Isabella Monroe",
    groom: "Alexander Whitfield",
    date: "2026-08-15",
    destination: "Santorini, Greece",
    status: "confirmed",
    guests: 280,
    budget: 185000,
  },
  {
    id: 2,
    name: "Enchanted Garden Gala",
    bride: "Sophia Laurent",
    groom: "James Harrington",
    date: "2026-09-22",
    destination: "Amalfi Coast, Italy",
    status: "planning",
    guests: 150,
    budget: 120000,
  },
  {
    id: 3,
    name: "Celestial Night Celebration",
    bride: "Emma Sinclair",
    groom: "William Ashford",
    date: "2026-07-10",
    destination: "Château de Chambord, France",
    status: "in_progress",
    guests: 200,
    budget: 250000,
  },
  {
    id: 4,
    name: "Ocean Breeze Romance",
    bride: "Charlotte Beaumont",
    groom: "Oliver Kensington",
    date: "2026-11-05",
    destination: "Maldives",
    status: "planning",
    guests: 80,
    budget: 300000,
  },
  {
    id: 5,
    name: "Royal Tuscan Soirée",
    bride: "Amelia Worthington",
    groom: "Sebastian Cross",
    date: "2026-06-28",
    destination: "Tuscany, Italy",
    status: "completed",
    guests: 320,
    budget: 210000,
  },
  {
    id: 6,
    name: "Alpine Elegance",
    bride: "Victoria Ashworth",
    groom: "Henry Blackwood",
    date: "2026-12-20",
    destination: "Swiss Alps, Switzerland",
    status: "confirmed",
    guests: 120,
    budget: 175000,
  },
  {
    id: 7,
    name: "Parisian Dream",
    bride: "Arabella St. Claire",
    groom: "Maximilian Duval",
    date: "2026-04-12",
    destination: "Paris, France",
    status: "cancelled",
    guests: 250,
    budget: 195000,
  },
  {
    id: 8,
    name: "Bali Sunset Vows",
    bride: "Genevieve Hale",
    groom: "Nathaniel Brooks",
    date: "2026-10-18",
    destination: "Bali, Indonesia",
    status: "in_progress",
    guests: 100,
    budget: 95000,
  },
];

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "planning", label: "Planning" },
  { value: "confirmed", label: "Confirmed" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const DESTINATION_OPTIONS = [
  { value: "", label: "All Destinations" },
  { value: "Greece", label: "Greece" },
  { value: "Italy", label: "Italy" },
  { value: "France", label: "France" },
  { value: "Maldives", label: "Maldives" },
  { value: "Switzerland", label: "Switzerland" },
  { value: "Indonesia", label: "Indonesia" },
];

const statusConfig = {
  planning: { label: "Planning", className: "badge-wedding-planning" },
  confirmed: { label: "Confirmed", className: "badge-wedding-confirmed" },
  in_progress: { label: "In Progress", className: "badge-wedding-inprogress" },
  completed: { label: "Completed", className: "badge-wedding-completed" },
  cancelled: { label: "Cancelled", className: "badge-wedding-cancelled" },
};

function formatDate(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function getDaysUntil(dateStr) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + "T00:00:00");
  const diff = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
  if (diff < 0) return "Past";
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return `${diff} days`;
}

function getInitials(name) {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function getInitialColor(name) {
  const colors = [
    "var(--indigo-500)",
    "var(--emerald-500)",
    "var(--amber-500)",
    "var(--rose-500)",
    "var(--sky-500)",
  ];
  let hash = 0;
  for (let i = 0; i < (name || "").length; i++)
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

export default function WeddingList() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterDestination, setFilterDestination] = useState("");
  const [sortField, setSortField] = useState("date");
  const [sortDir, setSortDir] = useState("asc");
  const navigate = useNavigate();

  const filtered = useMemo(() => {
    let list = [...SAMPLE_WEDDINGS];

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (w) =>
          w.name.toLowerCase().includes(q) ||
          w.bride.toLowerCase().includes(q) ||
          w.groom.toLowerCase().includes(q) ||
          w.destination.toLowerCase().includes(q)
      );
    }

    if (filterStatus) {
      list = list.filter((w) => w.status === filterStatus);
    }

    if (filterDestination) {
      list = list.filter((w) =>
        w.destination.toLowerCase().includes(filterDestination.toLowerCase())
      );
    }

    list.sort((a, b) => {
      let valA, valB;
      if (sortField === "date") {
        valA = new Date(a.date);
        valB = new Date(b.date);
      } else if (sortField === "name") {
        valA = a.name.toLowerCase();
        valB = b.name.toLowerCase();
      } else if (sortField === "guests") {
        valA = a.guests;
        valB = b.guests;
      } else if (sortField === "budget") {
        valA = a.budget;
        valB = b.budget;
      } else {
        valA = a[sortField];
        valB = b[sortField];
      }
      if (valA < valB) return sortDir === "asc" ? -1 : 1;
      if (valA > valB) return sortDir === "asc" ? 1 : -1;
      return 0;
    });

    return list;
  }, [searchQuery, filterStatus, filterDestination, sortField, sortDir]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field)
      return (
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          style={{ opacity: 0.3, marginLeft: 4 }}
        >
          <path d="M7 15l5 5 5-5" />
          <path d="M7 9l5-5 5 5" />
        </svg>
      );
    return (
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--indigo-400)"
        strokeWidth="2.5"
        style={{ marginLeft: 4 }}
      >
        {sortDir === "asc" ? (
          <path d="M7 15l5 5 5-5" />
        ) : (
          <path d="M7 9l5-5 5 5" />
        )}
      </svg>
    );
  };

  const totalWeddings = SAMPLE_WEDDINGS.length;
  const confirmedCount = SAMPLE_WEDDINGS.filter(
    (w) => w.status === "confirmed"
  ).length;
  const inProgressCount = SAMPLE_WEDDINGS.filter(
    (w) => w.status === "in_progress"
  ).length;
  const totalBudget = SAMPLE_WEDDINGS.reduce((s, w) => s + w.budget, 0);

  return (
    <div>
      {/* Decorative accent bar */}
      <div className="wedding-accent-bar" />

      {/* Page Header */}
      <div className="page-header">
        <div>
          <h2 style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--indigo-400)"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            Wedding Management
          </h2>
          <p>
            Curate and orchestrate luxury wedding celebrations with elegance.
          </p>
        </div>
        <button
          className="btn btn-primary wedding-add-btn"
          onClick={() => navigate("/weddings/create")}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add Wedding
        </button>
      </div>

      {/* Stats Overview */}
      <div className="stats-grid">
        <div className="stat-card accent-blue wedding-stat">
          <h4>Total Weddings</h4>
          <div className="value">{totalWeddings}</div>
          <div className="desc">Events in portfolio</div>
        </div>
        <div className="stat-card accent-green wedding-stat">
          <h4>Confirmed</h4>
          <div className="value">{confirmedCount}</div>
          <div className="desc">Ready to proceed</div>
        </div>
        <div className="stat-card accent-orange wedding-stat">
          <h4>In Progress</h4>
          <div className="value">{inProgressCount}</div>
          <div className="desc">Currently active</div>
        </div>
        <div className="stat-card accent-rose wedding-stat">
          <h4>Total Portfolio</h4>
          <div className="value">{formatCurrency(totalBudget)}</div>
          <div className="desc">Combined budget value</div>
        </div>
      </div>

      {/* Search & Filters */}
      <div
        className="table-card wedding-filters-card"
        style={{ padding: "20px", marginBottom: "20px", marginTop: 0 }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr 120px",
            gap: "16px",
            alignItems: "flex-end",
          }}
        >
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label>Search Weddings</label>
            <div style={{ position: "relative" }}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--slate-500)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  position: "absolute",
                  left: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  pointerEvents: "none",
                }}
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                placeholder="Search by name, couple, or destination..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: "36px", marginBottom: 0 }}
              />
            </div>
          </div>

          <div className="form-row" style={{ marginBottom: 0 }}>
            <label>Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row" style={{ marginBottom: 0 }}>
            <label>Destination</label>
            <select
              value={filterDestination}
              onChange={(e) => setFilterDestination(e.target.value)}
            >
              {DESTINATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            className="btn btn-secondary"
            onClick={() => {
              setSearchQuery("");
              setFilterStatus("");
              setFilterDestination("");
            }}
            style={{ height: "42px" }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="1 4 1 10 7 10" />
              <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
            </svg>
            Reset
          </button>
        </div>
      </div>

      {/* Results Count */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "12px",
        }}
      >
        <span
          style={{
            fontSize: "13px",
            color: "var(--slate-500)",
            fontWeight: "500",
          }}
        >
          Showing{" "}
          <strong style={{ color: "var(--slate-300)" }}>
            {filtered.length}
          </strong>{" "}
          of {totalWeddings} weddings
        </span>
      </div>

      {/* Wedding Table */}
      {filtered.length === 0 ? (
        <div
          className="table-card"
          style={{
            padding: "64px",
            textAlign: "center",
            color: "var(--slate-500)",
          }}
        >
          <svg
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--slate-600)"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ marginBottom: "16px", opacity: 0.5 }}
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
          <p style={{ fontSize: "15px", fontWeight: "600", marginBottom: "6px" }}>
            No weddings found
          </p>
          <p style={{ fontSize: "13px" }}>
            Try adjusting your search or filter criteria.
          </p>
        </div>
      ) : (
        <div className="table-card wedding-table-card">
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th
                    onClick={() => handleSort("name")}
                    style={{ cursor: "pointer", userSelect: "none" }}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Wedding Name <SortIcon field="name" />
                    </span>
                  </th>
                  <th>Bride &amp; Groom</th>
                  <th
                    onClick={() => handleSort("date")}
                    style={{ cursor: "pointer", userSelect: "none" }}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Wedding Date <SortIcon field="date" />
                    </span>
                  </th>
                  <th>Destination</th>
                  <th
                    onClick={() => handleSort("guests")}
                    style={{ cursor: "pointer", userSelect: "none" }}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Guests <SortIcon field="guests" />
                    </span>
                  </th>
                  <th
                    onClick={() => handleSort("budget")}
                    style={{ cursor: "pointer", userSelect: "none" }}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                      Budget <SortIcon field="budget" />
                    </span>
                  </th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((wedding) => {
                  const sc = statusConfig[wedding.status] || statusConfig.planning;
                  const brideColor = getInitialColor(wedding.bride);
                  const countdown = getDaysUntil(wedding.date);
                  return (
                    <tr key={wedding.id} className="wedding-row">
                      <td>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "2px",
                          }}
                        >
                          <span
                            style={{
                              fontWeight: "600",
                              color: "var(--slate-200)",
                              fontSize: "13px",
                            }}
                          >
                            {wedding.name}
                          </span>
                          <span
                            style={{
                              fontSize: "11px",
                              color: "var(--slate-600)",
                            }}
                          >
                            ID: WED-{String(wedding.id).padStart(4, "0")}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                          }}
                        >
                          <div className="wedding-couple-avatars">
                            <div
                              className="wedding-avatar"
                              style={{
                                background: `${brideColor}18`,
                                border: `1px solid ${brideColor}30`,
                                color: brideColor,
                              }}
                            >
                              {getInitials(wedding.bride)}
                            </div>
                            <div
                              className="wedding-avatar wedding-avatar-overlap"
                              style={{
                                background: `${getInitialColor(wedding.groom)}18`,
                                border: `1px solid ${getInitialColor(wedding.groom)}30`,
                                color: getInitialColor(wedding.groom),
                              }}
                            >
                              {getInitials(wedding.groom)}
                            </div>
                          </div>
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "1px",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "12px",
                                fontWeight: "500",
                                color: "var(--slate-300)",
                              }}
                            >
                              {wedding.bride}
                            </span>
                            <span
                              style={{
                                fontSize: "11px",
                                color: "var(--slate-500)",
                              }}
                            >
                              &amp; {wedding.groom}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "2px",
                          }}
                        >
                          <span
                            style={{
                              fontSize: "13px",
                              fontWeight: "500",
                              color: "var(--slate-300)",
                            }}
                          >
                            {formatDate(wedding.date)}
                          </span>
                          <span
                            className={`wedding-countdown ${countdown === "Past" ? "wedding-countdown-past" : ""}`}
                          >
                            {countdown === "Past" ? "Event passed" : countdown}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="var(--slate-500)"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                            <circle cx="12" cy="10" r="3" />
                          </svg>
                          <span style={{ fontSize: "13px" }}>
                            {wedding.destination}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span
                          style={{
                            fontWeight: "600",
                            color: "var(--slate-300)",
                          }}
                        >
                          {wedding.guests}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            fontWeight: "600",
                            color: "var(--slate-200)",
                            fontSize: "13px",
                          }}
                        >
                          {formatCurrency(wedding.budget)}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${sc.className}`}>
                          {sc.label}
                        </span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div className="actions-cell" style={{ justifyContent: "flex-end" }}>
                          <button
                            className="btn btn-sm btn-secondary"
                            onClick={() => navigate(`/weddings/${wedding.id}`)}
                            title="View Details"
                          >
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                            View
                          </button>
                          <button
                            className="btn btn-sm btn-secondary"
                            onClick={() =>
                              navigate(`/weddings/${wedding.id}/edit`)
                            }
                            title="Edit Wedding"
                          >
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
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
