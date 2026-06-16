const pool = require("../config/database");
const fs = require("fs").promises;
const path = require("path");

const AUDIT_LOGS_FILE = path.join(__dirname, "..", "data", "auditLogs.json");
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

// Fetch user name helper for logging
async function getUserName(userId) {
  try {
    const [rows] = await pool.query("SELECT name FROM users WHERE id = ?", [userId]);
    if (rows.length > 0) return rows[0].name;
  } catch (error) {
    console.error("getUserName DB error:", error.message || error);
  }
  try {
    const users = await readJsonFile(USERS_FILE);
    const user = users.find((u) => u.id === Number(userId));
    if (user) return user.name;
  } catch (error) {
    console.error("getUserName file fallback error:", error.message || error);
  }
  return `User ${userId}`;
}

exports.logAuditAction = async (actionType, oldValues, newValues, performedBy, description) => {
  const userName = await getUserName(performedBy);
  try {
    await pool.query(
      `INSERT INTO audit_logs (action_type, old_values, new_values, performed_by, description, created_at)
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [
        actionType,
        oldValues ? JSON.stringify(oldValues) : null,
        newValues ? JSON.stringify(newValues) : null,
        performedBy,
        description,
      ]
    );
    return;
  } catch (error) {
    console.error("DB logAuditAction failed, trying fallback:", error.message);
  }

  try {
    const logs = await readJsonFile(AUDIT_LOGS_FILE);
    const newLog = {
      id: logs.length > 0 ? Math.max(...logs.map((l) => l.id)) + 1 : 1,
      action_type: actionType,
      old_values: oldValues || null,
      new_values: newValues || null,
      performed_by: Number(performedBy),
      performed_by_name: userName,
      description,
      created_at: new Date().toISOString(),
    };
    logs.push(newLog);
    await writeJsonFile(AUDIT_LOGS_FILE, logs);
  } catch (fallbackError) {
    console.error("logAuditAction fallback failed:", fallbackError);
  }
};

exports.getAuditLogs = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.id, a.action_type, a.old_values, a.new_values, a.performed_by, 
              u.name AS performed_by_name, a.description, a.created_at
       FROM audit_logs a
       LEFT JOIN users u ON a.performed_by = u.id
       ORDER BY a.created_at DESC LIMIT 100`
    );
    
    // Parse JSON strings back to objects if database doesn't do it automatically
    const parsedRows = rows.map(row => ({
      ...row,
      old_values: typeof row.old_values === 'string' ? JSON.parse(row.old_values) : row.old_values,
      new_values: typeof row.new_values === 'string' ? JSON.parse(row.new_values) : row.new_values,
    }));
    return res.json(parsedRows);
  } catch (error) {
    console.error("DB getAuditLogs failed, trying fallback:", error.message);
  }

  try {
    const logs = await readJsonFile(AUDIT_LOGS_FILE);
    const sorted = logs.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return res.json(sorted.slice(0, 100));
  } catch (fallbackError) {
    console.error("getAuditLogs fallback failed:", fallbackError);
    return res.status(500).json({ message: "Failed to fetch audit logs." });
  }
};
