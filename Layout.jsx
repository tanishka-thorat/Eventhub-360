import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation, Outlet } from "react-router-dom";
import api from "../utils/api";

// SVG Icon components for a professional sidebar
const icons = {
  dashboard: (
    <svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
  ),
  profile: (
    <svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
  ),
  employees: (
    <svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
  ),
  leave: (
    <svg viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
  ),
  approval: (
    <svg viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
  ),
  assets: (
    <svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
  ),
  weddings: (
    <svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
  ),
  audit: (
    <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
  ),
  notifications: (
    <svg viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
  ),
  bell: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
  ),
  logout: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
  ),
};

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [role, setRole] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const storedRole = localStorage.getItem("role");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    if (storedRole) {
      setRole(storedRole.toLowerCase());
    }

    fetchNotifications();
    
    // Close dropdown on click outside
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotifDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await api.get("/notifications");
      const list = Array.isArray(response.data) ? response.data : [];
      setNotifications(list);
      setUnreadCount(list.filter((n) => !n.is_read).length);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  };

  const handleMarkAsRead = async (id, event) => {
    event.stopPropagation();
    try {
      await api.patch(`/notifications/${id}/read`);
      fetchNotifications();
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const unreads = notifications.filter((n) => !n.is_read);
      await Promise.all(unreads.map((n) => api.patch(`/notifications/${n.id}/read`)));
      fetchNotifications();
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("user");
    navigate("/");
  };

  // Determine current page title
  const getPageTitle = () => {
    const path = location.pathname;
    if (path === "/dashboard") return "Dashboard Analytics";
    if (path === "/profile") return "My Employee Profile";
    if (path.startsWith("/employees")) return "Employee Directory";
    if (path === "/apply-leave") return "Leave Application";
    if (path === "/leave-approval") return "Leave Approval Portal";
    if (path.startsWith("/assets/dashboard")) return "Asset Management Dashboard";
    if (path.startsWith("/assets")) return "Company Asset Registry";
    if (path.startsWith("/weddings")) return "Wedding Management";
    if (path === "/audit-logs") return "Audit Trail & Logs";
    if (path === "/notifications") return "All Notifications";
    return "Employee Management System";
  };

  // Access rights helpers
  const isAdminOrHR = role === "admin" || role === "hr";
  const isManagerOrAbove = role === "admin" || role === "hr" || role === "manager";

  // Get user initial for avatar
  const getUserInitial = () => {
    if (user?.name) return user.name.charAt(0).toUpperCase();
    return "U";
  };

  return (
    <div className="layout-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          EMS <span>Premium</span>
        </div>

        <ul className="sidebar-menu">
          {/* MAIN Section */}
          <li className="sidebar-section-label">Main</li>
          <li>
            <Link
              to="/dashboard"
              className={`sidebar-link ${location.pathname === "/dashboard" ? "active" : ""}`}
            >
              <span className="icon">{icons.dashboard}</span>
              <span>Dashboard</span>
            </Link>
          </li>
          
          <li>
            <Link
              to="/profile"
              className={`sidebar-link ${location.pathname === "/profile" ? "active" : ""}`}
            >
              <span className="icon">{icons.profile}</span>
              <span>My Profile</span>
            </Link>
          </li>

          {isManagerOrAbove && (
            <li>
              <Link
                to="/employees"
                className={`sidebar-link ${location.pathname.startsWith("/employees") ? "active" : ""}`}
              >
                <span className="icon">{icons.employees}</span>
                <span>Employees</span>
              </Link>
            </li>
          )}

          {/* LEAVE Section */}
          <li className="sidebar-section-label">Leave Management</li>
          <li>
            <Link
              to="/apply-leave"
              className={`sidebar-link ${location.pathname === "/apply-leave" ? "active" : ""}`}
            >
              <span className="icon">{icons.leave}</span>
              <span>Apply Leave</span>
            </Link>
          </li>

          {isManagerOrAbove && (
            <li>
              <Link
                to="/leave-approval"
                className={`sidebar-link ${location.pathname === "/leave-approval" ? "active" : ""}`}
              >
                <span className="icon">{icons.approval}</span>
                <span>Leave Approvals</span>
              </Link>
            </li>
          )}

          {/* ASSETS Section */}
          {isManagerOrAbove && (
            <>
              <li className="sidebar-section-label">Assets</li>
              <li>
                <Link
                  to="/assets/dashboard"
                  className={`sidebar-link ${location.pathname.startsWith("/assets") ? "active" : ""}`}
                >
                  <span className="icon">{icons.assets}</span>
                  <span>Asset Management</span>
                </Link>
              </li>
            </>
          )}

          {/* WEDDINGS Section */}
          <li className="sidebar-section-label">Weddings</li>
          <li>
            <Link
              to="/weddings"
              className={`sidebar-link ${location.pathname.startsWith("/weddings") ? "active" : ""}`}
            >
              <span className="icon">{icons.weddings}</span>
              <span>Wedding List</span>
            </Link>
          </li>

          {/* SYSTEM Section */}
          <li className="sidebar-section-label">System</li>
          {isAdminOrHR && (
            <li>
              <Link
                to="/audit-logs"
                className={`sidebar-link ${location.pathname === "/audit-logs" ? "active" : ""}`}
              >
                <span className="icon">{icons.audit}</span>
                <span>Audit Trail</span>
              </Link>
            </li>
          )}

          <li>
            <Link
              to="/notifications"
              className={`sidebar-link ${location.pathname === "/notifications" ? "active" : ""}`}
            >
              <span className="icon">{icons.notifications}</span>
              <span>Notifications</span>
            </Link>
          </li>
        </ul>
      </aside>

      {/* Main Content Area */}
      <div className="main-wrapper">
        <nav className="header-nav">
          <div className="header-title">
            <h1>{getPageTitle()}</h1>
          </div>
          
          <div className="header-right">
            {/* Notification Bell Dropdown */}
            <div className="notification-bell-container" ref={dropdownRef}>
              <div 
                className="notification-bell" 
                onClick={() => {
                  setShowNotifDropdown(!showNotifDropdown);
                  if (!showNotifDropdown) fetchNotifications();
                }}
              >
                {icons.bell}
                {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
              </div>

              {showNotifDropdown && (
                <div className="notification-dropdown">
                  <div className="dropdown-header">
                    <h4>Notifications</h4>
                    {unreadCount > 0 && (
                      <button onClick={handleMarkAllRead}>Mark all read</button>
                    )}
                  </div>
                  <ul className="dropdown-list">
                    {notifications.length === 0 ? (
                      <li className="dropdown-empty">No notifications yet</li>
                    ) : (
                      notifications.slice(0, 5).map((notif) => (
                        <li 
                          key={notif.id} 
                          className={`dropdown-item ${!notif.is_read ? "unread" : ""}`}
                          onClick={() => {
                            navigate("/notifications");
                            setShowNotifDropdown(false);
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                            <h5>{notif.title}</h5>
                            {!notif.is_read && (
                              <button 
                                style={{ background: "none", border: "none", color: "var(--indigo-400)", fontSize: "12px", cursor: "pointer", fontWeight: "600", padding: "2px 4px" }}
                                onClick={(e) => handleMarkAsRead(notif.id, e)}
                              >
                                ✓
                              </button>
                            )}
                          </div>
                          <p>{notif.message}</p>
                          <span className="time">{new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </li>
                      ))
                    )}
                  </ul>
                  <div style={{ borderTop: "1px solid var(--slate-700)", textAlign: "center" }}>
                    <button 
                      style={{ width: "100%", padding: "12px", background: "none", border: "none", color: "var(--indigo-400)", fontWeight: "600", fontSize: "12px", cursor: "pointer", fontFamily: "Inter, sans-serif" }}
                      onClick={() => {
                        navigate("/notifications");
                        setShowNotifDropdown(false);
                      }}
                    >
                      View All Notifications
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Info */}
            {user && (
              <div className="user-badge">
                <div style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, var(--indigo-500), var(--indigo-400))",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "white",
                  fontSize: "12px",
                  fontWeight: "700",
                  flexShrink: 0,
                }}>
                  {getUserInitial()}
                </div>
                <span>{user.name}</span>
                <span className="role">{role}</span>
              </div>
            )}

            <button className="logout-btn" onClick={handleLogout}>
              {icons.logout}
              <span style={{ marginLeft: "6px" }}>Logout</span>
            </button>
          </div>
        </nav>

        {/* Main Content Pane */}
        <main className="page-container">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
