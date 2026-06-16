import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/");
      return;
    }

    const storedUser = localStorage.getItem("user");
    if (storedUser) setUser(JSON.parse(storedUser));

    // Fetch employee stats
    api.get("/employees/stats")
      .then((res) => {
        if (res.data.message) {
          setError(res.data.message);
          return;
        }
        setStats(res.data);
      })
      .catch(() => setError("Unable to load dashboard statistics."));

    // Fetch recent notifications for dashboard display
    api.get("/notifications")
      .then((res) => {
        setRecentNotifications(Array.isArray(res.data) ? res.data.slice(0, 4) : []);
      })
      .catch((err) => {
        console.error("Failed to load notifications:", err);
      });
  }, [navigate]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const quickActions = [
    { icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
      </svg>
    ), label: "My Profile", desc: "View & edit profile", path: "/profile", color: "var(--indigo-500)" },
    { icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
      </svg>
    ), label: "Apply Leave", desc: "Submit leave request", path: "/apply-leave", color: "var(--emerald-500)" },
    { icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
    ), label: "Directory", desc: "Manage employees", path: "/employees", color: "var(--amber-500)" },
    { icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
      </svg>
    ), label: "Assets", desc: "Track allocations", path: "/assets/dashboard", color: "var(--rose-500)" },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>{getGreeting()}{user?.name ? `, ${user.name}` : ""}</h2>
          <p>Here's what's happening with your organization today.</p>
        </div>
        <div style={{ 
          fontSize: "13px", 
          color: "var(--slate-500)", 
          background: "var(--slate-800)", 
          padding: "8px 16px", 
          borderRadius: "8px", 
          border: "1px solid var(--slate-700)" 
        }}>
          {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
        </div>
      </div>

      {error && <p className="error-message">{error}</p>}

      {/* Analytics Grid */}
      <div className="stats-grid">
        <div className="stat-card accent-blue">
          <h4>Total Active Employees</h4>
          <div className="value">{stats?.totalEmployees ?? "0"}</div>
          <p className="desc">Registered workforce members</p>
        </div>
        <div className="stat-card accent-green">
          <h4>Departments</h4>
          <div className="value">{stats?.totalDepartments ?? "0"}</div>
          <p className="desc">Operational business units</p>
        </div>
        <div className="stat-card accent-orange">
          <h4>Skills Registered</h4>
          <div className="value">{stats?.totalSkills ?? "0"}</div>
          <p className="desc">Core competencies cataloged</p>
        </div>
      </div>

      <div className="split-layout">
        {/* Quick Actions */}
        <div className="info-pane">
          <h3>Quick Actions</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            {quickActions.map((action, i) => (
              <div
                key={i}
                onClick={() => navigate(action.path)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "14px",
                  padding: "16px",
                  background: "var(--slate-800)",
                  border: "1px solid var(--slate-700)",
                  borderRadius: "12px",
                  cursor: "pointer",
                  transition: "all 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = action.color;
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = `0 4px 12px ${action.color}20`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "var(--slate-700)";
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <div style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "10px",
                  background: `${action.color}15`,
                  border: `1px solid ${action.color}30`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: action.color,
                  flexShrink: 0,
                }}>
                  {action.icon}
                </div>
                <div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "var(--slate-200)" }}>{action.label}</div>
                  <div style={{ fontSize: "11px", color: "var(--slate-500)", marginTop: "2px" }}>{action.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Updates */}
        <div className="info-pane">
          <h3>Recent Updates</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
            {recentNotifications.length === 0 ? (
              <p style={{ color: "var(--slate-600)", fontSize: "13px", textAlign: "center", padding: "24px 0" }}>
                No recent notifications or updates.
              </p>
            ) : (
              recentNotifications.map((notif) => (
                <div 
                  key={notif.id} 
                  style={{ 
                    padding: "14px 16px", 
                    borderBottom: "1px solid rgba(148, 163, 184, 0.05)",
                    display: "flex", 
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderRadius: "8px",
                    transition: "background 0.15s ease",
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = "rgba(148, 163, 184, 0.03)"}
                  onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: "13px", fontWeight: "600", color: "var(--slate-200)" }}>{notif.title}</div>
                    <div style={{ fontSize: "12px", color: "var(--slate-500)", marginTop: "3px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{notif.message}</div>
                  </div>
                  <span style={{ 
                    fontSize: "10px", 
                    color: "var(--slate-600)", 
                    marginLeft: "12px",
                    whiteSpace: "nowrap",
                    background: "var(--slate-800)",
                    padding: "3px 8px",
                    borderRadius: "var(--radius-full)",
                  }}>
                    {new Date(notif.created_at).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
