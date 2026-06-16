import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

export default function NotificationsList() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const response = await api.get("/notifications");
      setNotifications(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error(err);
      setError("Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((notif) =>
          notif.id === id ? { ...notif, is_read: true } : notif
        )
      );
    } catch (err) {
      console.error(err);
      setError("Failed to mark notification as read.");
    }
  };

  const markAllAsRead = async () => {
    try {
      const unreads = notifications.filter((n) => !n.is_read);
      await Promise.all(
        unreads.map((notif) => api.patch(`/notifications/${notif.id}/read`))
      );
      setNotifications((prev) =>
        prev.map((notif) => ({ ...notif, is_read: true }))
      );
    } catch (err) {
      console.error(err);
      setError("Failed to mark all notifications as read.");
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
            <h2>Notifications Center</h2>
            {unreadCount > 0 && (
              <span className="badge badge-danger" style={{ animation: "pulse-glow 2s infinite" }}>
                {unreadCount} Unread
              </span>
            )}
          </div>
          <p>Stay updated on approvals, asset allocations, and system events.</p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          {unreadCount > 0 && (
            <button className="btn btn-primary" onClick={markAllAsRead}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              Mark All Read
            </button>
          )}
          <button className="btn btn-secondary" onClick={fetchNotifications}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div className="loading-container">Loading your notifications...</div>
      ) : notifications.length === 0 ? (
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
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          </div>
          <h3 style={{ fontSize: "16px", fontWeight: "600", color: "var(--slate-200)", marginBottom: "4px" }}>You're all caught up!</h3>
          <p style={{ color: "var(--slate-500)", fontSize: "13px" }}>No new notifications or alerts.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", maxWidth: "800px" }}>
          {notifications.map((notif) => (
            <div
              key={notif.id}
              style={{
                background: notif.is_read ? "var(--glass-bg)" : "rgba(30, 41, 59, 0.9)",
                backdropFilter: "var(--glass-backdrop)",
                border: "1px solid",
                borderColor: notif.is_read ? "var(--glass-border)" : "var(--indigo-500)",
                borderRadius: "12px",
                padding: "20px",
                display: "flex",
                gap: "16px",
                transition: "var(--transition)",
                boxShadow: notif.is_read ? "none" : "0 4px 20px rgba(99, 102, 241, 0.15)",
                position: "relative",
                overflow: "hidden"
              }}
            >
              {!notif.is_read && (
                <div style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: "4px",
                  background: "var(--indigo-500)",
                  boxShadow: "0 0 10px rgba(99, 102, 241, 0.5)"
                }} />
              )}
              
              <div style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                background: notif.is_read ? "var(--slate-800)" : "rgba(99, 102, 241, 0.1)",
                color: notif.is_read ? "var(--slate-500)" : "var(--indigo-400)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                border: notif.is_read ? "1px solid var(--slate-700)" : "1px solid rgba(99, 102, 241, 0.3)"
              }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
              </div>

              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "6px" }}>
                  <h4 style={{ fontSize: "15px", fontWeight: notif.is_read ? "600" : "700", color: notif.is_read ? "var(--slate-200)" : "var(--white)" }}>
                    {notif.title}
                  </h4>
                  <span style={{ fontSize: "11px", color: "var(--slate-500)", fontFamily: "'JetBrains Mono', monospace", background: "var(--slate-950)", padding: "4px 8px", borderRadius: "6px" }}>
                    {new Date(notif.created_at).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                  </span>
                </div>
                
                <p style={{ fontSize: "14px", color: notif.is_read ? "var(--slate-400)" : "var(--slate-300)", lineHeight: "1.5", marginBottom: notif.is_read ? "0" : "12px" }}>
                  {notif.message}
                </p>

                {!notif.is_read && (
                  <button
                    onClick={() => markAsRead(notif.id)}
                    className="btn btn-sm"
                    style={{ 
                      background: "transparent", 
                      border: "1px solid var(--indigo-500)", 
                      color: "var(--indigo-400)",
                      padding: "4px 12px",
                      fontSize: "11px"
                    }}
                  >
                    Mark as Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
