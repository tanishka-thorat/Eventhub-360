const pool = require("../config/database");
const fs = require("fs").promises;
const path = require("path");

const NOTIFICATIONS_FILE = path.join(__dirname, "..", "data", "notifications.json");
const USERS_FILE = path.join(__dirname, "..", "data", "users.json");

async function readJsonFile(filePath, fallback = []) {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : fallback;
  } catch (error) {
    if (error.code === "ENOENT") return fallback;
    console.error(`Failed to read ${filePath}:`, error);
    return fallback;
  }
}

async function writeJsonFile(filePath, data) {
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
  } catch (error) {
    console.error(`Failed to write ${filePath}:`, error);
    throw error;
  }
}

// Helper to create notifications
exports.createNotification = async (userId, title, message, type = "system") => {
  try {
    // Try DB first
    await pool.query(
      `INSERT INTO notifications (user_id, title, message, type, is_read, created_at)
       VALUES (?, ?, ?, ?, 0, NOW())`,
      [userId, title, message, type]
    );
    return;
  } catch (error) {
    console.error("createNotification DB error:", error.message || error);
  }

  try {
    const notifications = await readJsonFile(NOTIFICATIONS_FILE);
    const newNotif = {
      id: notifications.length > 0 ? Math.max(...notifications.map((n) => n.id)) + 1 : 1,
      user_id: Number(userId),
      title,
      message,
      type,
      is_read: false,
      created_at: new Date().toISOString(),
    };
    notifications.push(newNotif);
    await writeJsonFile(NOTIFICATIONS_FILE, notifications);
  } catch (fallbackError) {
    console.error("createNotification fallback failed:", fallbackError);
  }
};

// Helper to notify multiple roles (e.g. managers and HR for leave approvals)
exports.notifyRoles = async (roles, title, message, type = "system") => {
  try {
    const [rows] = await pool.query(
      "SELECT id FROM users WHERE role IN (?)",
      [roles]
    );
    for (const row of rows) {
      await exports.createNotification(row.id, title, message, type);
    }
    if (rows.length > 0) return;
  } catch (error) {
    console.error("notifyRoles DB error:", error.message || error);
  }

  try {
    const users = await readJsonFile(USERS_FILE);
    const matchedUsers = users.filter((u) => roles.includes(u.role || "employee"));
    for (const u of matchedUsers) {
      await exports.createNotification(u.id, title, message, type);
    }
  } catch (err) {
    console.error("notifyRoles fallback failed:", err);
  }
};

exports.getNotifications = async (req, res) => {
  const userId = req.user.id;

  try {
    const [rows] = await pool.query(
      `SELECT id, user_id, title, message, type, is_read, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC LIMIT 50`,
      [userId]
    );
    return res.json(rows);
  } catch (error) {
    console.error("getNotifications DB error:", error.message || error);
  }

  try {
    const notifications = await readJsonFile(NOTIFICATIONS_FILE);
    const userNotifs = notifications
      .filter((n) => n.user_id === Number(userId))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return res.json(userNotifs);
  } catch (fallbackError) {
    console.error("getNotifications fallback failed:", fallbackError);
    return res.status(500).json({ message: "Failed to fetch notifications." });
  }
};

exports.markAsRead = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const [result] = await pool.query(
      `UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`,
      [id, userId]
    );
    if (result.affectedRows > 0) {
      return res.json({ message: "Notification marked as read." });
    }
    // DB row not found — fall through to file-based lookup
  } catch (error) {
    console.error("markAsRead DB error:", error.message || error);
  }

  try {
    const notifications = await readJsonFile(NOTIFICATIONS_FILE);
    const index = notifications.findIndex((n) => n.id === Number(id) && n.user_id === Number(userId));
    if (index !== -1) {
      notifications[index].is_read = true;
      await writeJsonFile(NOTIFICATIONS_FILE, notifications);
      return res.json({ message: "Notification marked as read." });
    }
    return res.status(404).json({ message: "Notification not found." });
  } catch (fallbackError) {
    console.error("markAsRead fallback failed:", fallbackError);
    return res.status(500).json({ message: "Failed to update notification status." });
  }
};
