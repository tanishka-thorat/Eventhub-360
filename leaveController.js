const pool = require("../config/database");
const fs = require("fs").promises;
const path = require("path");

const { logAuditAction } = require("./auditLogController");
const { createNotification, notifyRoles } = require("./notificationController");

const LEAVE_TYPES_FILE = path.join(__dirname, "..", "data", "leaveTypes.json");
const LEAVE_BALANCES_FILE = path.join(__dirname, "..", "data", "leaveBalances.json");
const LEAVE_REQUESTS_FILE = path.join(__dirname, "..", "data", "leaveRequests.json");
const EMPLOYEES_FILE = path.join(__dirname, "..", "data", "employees.json");

const defaultLeaveTypes = [
  {
    id: 1,
    name: "Sick Leave",
    description: "Leave for illness or medical appointments.",
    default_entitlement_days: 12,
    requires_approval: true,
    active: true,
  },
  {
    id: 2,
    name: "Casual Leave",
    description: "Short-term leave for personal needs.",
    default_entitlement_days: 10,
    requires_approval: true,
    active: true,
  },
  {
    id: 3,
    name: "Earned Leave",
    description: "Leave earned through completed work hours.",
    default_entitlement_days: 20,
    requires_approval: true,
    active: true,
  },
];

const defaultLeaveBalances = [
  {
    id: 1,
    employee_id: 1,
    leave_type_id: 1,
    year: new Date().getFullYear(),
    entitlement_days: 12,
    used_days: 2,
    accrued_days: 2,
    remaining_days: 10,
    last_updated: new Date().toISOString(),
  },
  {
    id: 2,
    employee_id: 1,
    leave_type_id: 2,
    year: new Date().getFullYear(),
    entitlement_days: 10,
    used_days: 1,
    accrued_days: 1,
    remaining_days: 9,
    last_updated: new Date().toISOString(),
  },
  {
    id: 3,
    employee_id: 1,
    leave_type_id: 3,
    year: new Date().getFullYear(),
    entitlement_days: 20,
    used_days: 5,
    accrued_days: 5,
    remaining_days: 15,
    last_updated: new Date().toISOString(),
  },
];

const defaultLeaveRequests = [];

const isNumber = (value) => !Number.isNaN(Number(value));

async function readJsonFile(filePath, fallback = []) {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : fallback;
  } catch (error) {
    if (error.code === "ENOENT") {
      return fallback;
    }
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

async function loadFallbackLeaveTypes() {
  const types = await readJsonFile(LEAVE_TYPES_FILE, defaultLeaveTypes);
  if (types.length === 0) {
    await writeJsonFile(LEAVE_TYPES_FILE, defaultLeaveTypes);
    return defaultLeaveTypes;
  }
  return types;
}

async function loadFallbackLeaveBalances() {
  const balances = await readJsonFile(LEAVE_BALANCES_FILE, defaultLeaveBalances);
  if (balances.length === 0) {
    await writeJsonFile(LEAVE_BALANCES_FILE, defaultLeaveBalances);
    return defaultLeaveBalances;
  }
  return balances;
}

async function loadFallbackLeaveRequests() {
  const requests = await readJsonFile(LEAVE_REQUESTS_FILE, defaultLeaveRequests);
  if (requests.length === 0) {
    await writeJsonFile(LEAVE_REQUESTS_FILE, defaultLeaveRequests);
    return defaultLeaveRequests;
  }
  return requests;
}

async function loadFallbackEmployees() {
  const employees = await readJsonFile(EMPLOYEES_FILE, []);
  return employees;
}

function buildRequestView(request, employees, leaveTypes) {
  const employee = employees.find((item) => item.id === request.employee_id) || {};
  const leaveType = leaveTypes.find((item) => item.id === request.leave_type_id) || {};

  return {
    leave_request_id: request.id,
    employee_id: request.employee_id,
    employee_name: employee.name || `Employee ${request.employee_id}`,
    employee_email: employee.email || "",
    department_id: employee.department_id || null,
    department_name: employee.department_name || null,
    leave_type_id: request.leave_type_id,
    leave_type_name: leaveType.name || `Leave Type ${request.leave_type_id}`,
    start_date: request.start_date,
    end_date: request.end_date,
    partial_day: Boolean(request.partial_day),
    partial_day_type: request.partial_day_type || null,
    requested_days: Number(request.requested_days),
    reason: request.reason || null,
    status: request.status,
    submitted_at: request.submitted_at,
    reviewed_by: request.reviewed_by || null,
    reviewed_at: request.reviewed_at || null,
    approval_notes: request.approval_notes || null,
  };
}

exports.getLeaveTypes = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, description, default_entitlement_days, requires_approval, active
       FROM leave_types
       WHERE active = 1`
    );

    if (Array.isArray(rows) && rows.length > 0) {
      return res.json(rows);
    }
  } catch (error) {
    console.error("getLeaveTypes DB error:", error.message || error);
  }

  const fallbackTypes = await loadFallbackLeaveTypes();
  return res.json(fallbackTypes);
};

exports.getLeaveBalance = async (req, res) => {
  const employee_id = req.user?.id;
  if (!employee_id) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const year = new Date().getFullYear();

  try {
    const [rows] = await pool.query(
      `SELECT lb.leave_type_id,
              lt.name AS leave_type_name,
              lb.entitlement_days,
              lb.used_days,
              lb.remaining_days,
              lb.year
       FROM leave_balances lb
       JOIN leave_types lt ON lb.leave_type_id = lt.id
       WHERE lb.employee_id = ? AND lb.year = ?`,
      [employee_id, year]
    );

    if (Array.isArray(rows) && rows.length > 0) {
      return res.json(rows);
    }
  } catch (error) {
    console.error("getLeaveBalance DB error:", error.message || error);
  }

  const balances = await loadFallbackLeaveBalances();
  const leaveTypes = await loadFallbackLeaveTypes();
  const employeeBalances = balances
    .filter((row) => row.employee_id === employee_id && row.year === year)
    .map((row) => ({
      leave_type_id: row.leave_type_id,
      leave_type_name:
        leaveTypes.find((type) => type.id === row.leave_type_id)?.name || `Leave Type ${row.leave_type_id}`,
      entitlement_days: row.entitlement_days,
      used_days: row.used_days,
      remaining_days: row.remaining_days,
      year: row.year,
    }));

  return res.json(employeeBalances);
};

exports.applyLeave = async (req, res) => {
  const employee_id = req.user?.id;
  const {
    leave_type_id,
    start_date,
    end_date,
    requested_days,
    reason,
    partial_day,
    partial_day_type,
  } = req.body;

  if (!employee_id || !leave_type_id || !start_date || !end_date || !requested_days) {
    return res.status(400).json({ message: "Missing required leave request fields." });
  }

  const requestedDaysNumber = Number(requested_days);
  if (!isNumber(requestedDaysNumber) || requestedDaysNumber <= 0) {
    return res.status(400).json({ message: "Requested days must be a positive number." });
  }

  const year = new Date(start_date).getFullYear();
  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [balanceRows] = await connection.query(
      `SELECT id, entitlement_days, used_days, remaining_days
       FROM leave_balances
       WHERE employee_id = ? AND leave_type_id = ? AND year = ?
       FOR UPDATE`,
      [employee_id, leave_type_id, year]
    );

    if (balanceRows.length === 0) {
      await connection.rollback();
      throw new Error("No balance row found");
    }

    const balance = balanceRows[0];
    const remainingDaysNumber = Number(balance.remaining_days);
    if (remainingDaysNumber < requestedDaysNumber) {
      await connection.rollback();
      return res.status(400).json({ message: "Insufficient leave balance for this leave type." });
    }

    const newUsed = Number(balance.used_days) + requestedDaysNumber;
    const newRemaining = remainingDaysNumber - requestedDaysNumber;

    await connection.query(
      `UPDATE leave_balances
       SET used_days = ?, remaining_days = ?, last_updated = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [newUsed, newRemaining, balance.id]
    );

    const [result] = await connection.query(
      `INSERT INTO leave_requests
       (employee_id, leave_type_id, start_date, end_date, partial_day, partial_day_type,
        requested_days, reason, status, submitted_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [
        employee_id,
        leave_type_id,
        start_date,
        end_date,
        partial_day ? 1 : 0,
        partial_day_type || null,
        requestedDaysNumber,
        reason || null,
      ]
    );

    await connection.commit();

    // Log Audit and Notify
    await logAuditAction(
      "leave_applied",
      null,
      { leave_type_id, start_date, end_date, requested_days, reason, partial_day, partial_day_type },
      employee_id,
      `Employee applied for ${requested_days} days of leave starting ${start_date}`
    );
    await notifyRoles(
      ["manager", "hr", "admin"],
      "New Leave Request Pending",
      `Employee ID ${employee_id} has applied for leave from ${start_date} to ${end_date}.`,
      "leave"
    );

    return res.status(201).json({
      message: "Leave request submitted successfully.",
      leaveRequestId: result.insertId,
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Rollback failed:", rollbackError);
      }
    }

    console.error("applyLeave DB error:", error.message || error);
  } finally {
    if (connection) {
      connection.release();
    }
  }

  try {
    const balances = await loadFallbackLeaveBalances();
    const requests = await loadFallbackLeaveRequests();

    const balanceIndex = balances.findIndex(
      (row) =>
        row.employee_id === employee_id &&
        row.leave_type_id === Number(leave_type_id) &&
        row.year === year
    );

    if (balanceIndex === -1) {
      return res.status(400).json({ message: "No leave balance found for the selected leave type and year." });
    }

    const balance = balances[balanceIndex];
    if (Number(balance.remaining_days) < requestedDaysNumber) {
      return res.status(400).json({ message: "Insufficient leave balance for this leave type." });
    }

    balance.used_days = Number(balance.used_days) + requestedDaysNumber;
    balance.remaining_days = Number(balance.remaining_days) - requestedDaysNumber;
    balance.last_updated = new Date().toISOString();
    balances[balanceIndex] = balance;
    await writeJsonFile(LEAVE_BALANCES_FILE, balances);

    const newRequest = {
      id: requests.length > 0 ? Math.max(...requests.map((item) => item.id)) + 1 : 1,
      employee_id,
      leave_type_id: Number(leave_type_id),
      start_date,
      end_date,
      partial_day: Boolean(partial_day),
      partial_day_type: partial_day_type || null,
      requested_days: requestedDaysNumber,
      reason: reason || null,
      status: "pending",
      submitted_at: new Date().toISOString(),
      reviewed_by: null,
      reviewed_at: null,
      approval_notes: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    requests.push(newRequest);
    await writeJsonFile(LEAVE_REQUESTS_FILE, requests);

    // Log Audit and Notify Fallback
    await logAuditAction(
      "leave_applied",
      null,
      { leave_type_id, start_date, end_date, requested_days, reason, partial_day, partial_day_type },
      employee_id,
      `Employee applied for ${requested_days} days of leave starting ${start_date} (Fallback)`
    );
    await notifyRoles(
      ["manager", "hr", "admin"],
      "New Leave Request Pending",
      `Employee ID ${employee_id} has applied for leave from ${start_date} to ${end_date}.`,
      "leave"
    );

    return res.status(201).json({
      message: "Leave request submitted successfully.",
      leaveRequestId: newRequest.id,
    });
  } catch (fallbackError) {
    console.error("applyLeave fallback error:", fallbackError);
    return res.status(500).json({ message: "Failed to submit leave request." });
  }
};

exports.getLeaveRequestsForApproval = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT lr.id AS leave_request_id,
              lr.employee_id,
              e.name AS employee_name,
              e.email AS employee_email,
              d.id AS department_id,
              d.name AS department_name,
              lt.id AS leave_type_id,
              lt.name AS leave_type_name,
              lr.start_date,
              lr.end_date,
              lr.partial_day,
              lr.partial_day_type,
              lr.requested_days,
              lr.reason,
              lr.status,
              lr.submitted_at,
              lr.reviewed_by,
              lr.reviewed_at,
              lr.approval_notes
       FROM leave_requests lr
       JOIN employees e ON lr.employee_id = e.id
       LEFT JOIN departments d ON e.department_id = d.id
       JOIN leave_types lt ON lr.leave_type_id = lt.id
       WHERE lr.status = 'pending'
       ORDER BY lr.submitted_at DESC`
    );

    return res.json(rows);
  } catch (error) {
    console.error("getLeaveRequestsForApproval DB error:", error.message || error);
  }

  try {
    const requests = await loadFallbackLeaveRequests();
    const employees = await loadFallbackEmployees();
    const leaveTypes = await loadFallbackLeaveTypes();
    const pendingRequests = requests
      .filter((request) => request.status === "pending")
      .sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at))
      .map((request) => buildRequestView(request, employees, leaveTypes));

    return res.json(pendingRequests);
  } catch (fallbackError) {
    console.error("getLeaveRequestsForApproval fallback error:", fallbackError);
    return res.status(500).json({ message: "Failed to fetch leave requests for approval." });
  }
};

exports.updateLeaveStatus = async (req, res) => {
  const reviewerId = req.user?.id;
  const leaveRequestId = Number(req.params.id);
  const { status, approval_notes } = req.body;

  if (!reviewerId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  if (!status || !["approved", "rejected", "cancelled"].includes(status)) {
    return res.status(400).json({ message: "Invalid status. Use approved, rejected, or cancelled." });
  }

  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [requestRows] = await connection.query(
      `SELECT * FROM leave_requests WHERE id = ? FOR UPDATE`,
      [leaveRequestId]
    );

    if (requestRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: "Leave request not found." });
    }

    const request = requestRows[0];
    if (request.status !== "pending") {
      await connection.rollback();
      return res.status(400).json({ message: "Only pending leave requests can be updated." });
    }

    if (status !== "approved") {
      const year = new Date(request.start_date).getFullYear();
      const [balanceRows] = await connection.query(
        `SELECT id, used_days, remaining_days FROM leave_balances WHERE employee_id = ? AND leave_type_id = ? AND year = ? FOR UPDATE`,
        [request.employee_id, request.leave_type_id, year]
      );

      if (balanceRows.length > 0) {
        const balance = balanceRows[0];
        const restoredUsed = Number(balance.used_days) - Number(request.requested_days);
        const restoredRemaining = Number(balance.remaining_days) + Number(request.requested_days);

        await connection.query(
          `UPDATE leave_balances SET used_days = ?, remaining_days = ?, last_updated = CURRENT_TIMESTAMP WHERE id = ?`,
          [Math.max(0, restoredUsed), restoredRemaining, balance.id]
        );
      }
    }

    await connection.query(
      `UPDATE leave_requests
       SET status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP, approval_notes = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [status, reviewerId, approval_notes || null, leaveRequestId]
    );

    await connection.commit();

    // Log Audit and Notify Employee
    await logAuditAction(
      `leave_${status}`,
      { status: request.status, approval_notes: request.approval_notes },
      { status, approval_notes },
      reviewerId,
      `Leave request ID ${leaveRequestId} was ${status} by reviewer ID ${reviewerId}`
    );
    await createNotification(
      request.employee_id,
      `Leave Request ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      `Your leave request starting ${request.start_date} has been ${status}. Notes: ${approval_notes || "None"}`,
      "leave"
    );

    return res.json({ message: `Leave request ${status} successfully.` });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Rollback failed:", rollbackError);
      }
    }

    console.error("updateLeaveStatus DB error:", error.message || error);
  } finally {
    if (connection) {
      connection.release();
    }
  }

  try {
    const requests = await loadFallbackLeaveRequests();
    const requestIndex = requests.findIndex((item) => item.id === leaveRequestId);

    if (requestIndex === -1) {
      return res.status(404).json({ message: "Leave request not found." });
    }

    const request = requests[requestIndex];
    if (request.status !== "pending") {
      return res.status(400).json({ message: "Only pending leave requests can be updated." });
    }

    if (status !== "approved") {
      const balances = await loadFallbackLeaveBalances();
      const year = new Date(request.start_date).getFullYear();
      const balanceIndex = balances.findIndex(
        (row) =>
          row.employee_id === request.employee_id &&
          row.leave_type_id === request.leave_type_id &&
          row.year === year
      );

      if (balanceIndex !== -1) {
        const balance = balances[balanceIndex];
        balance.used_days = Math.max(0, Number(balance.used_days) - Number(request.requested_days));
        balance.remaining_days = Number(balance.remaining_days) + Number(request.requested_days);
        balance.last_updated = new Date().toISOString();
        balances[balanceIndex] = balance;
        await writeJsonFile(LEAVE_BALANCES_FILE, balances);
      }
    }

    const updatedRequest = {
      ...request,
      status,
      reviewed_by: reviewerId,
      reviewed_at: new Date().toISOString(),
      approval_notes: approval_notes || null,
      updated_at: new Date().toISOString(),
    };

    requests[requestIndex] = updatedRequest;
    await writeJsonFile(LEAVE_REQUESTS_FILE, requests);

    // Log Audit and Notify Employee Fallback
    await logAuditAction(
      `leave_${status}`,
      { status: request.status, approval_notes: request.approval_notes },
      { status, approval_notes },
      reviewerId,
      `Leave request ID ${leaveRequestId} was ${status} by reviewer ID ${reviewerId} (Fallback)`
    );
    await createNotification(
      request.employee_id,
      `Leave Request ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      `Your leave request starting ${request.start_date} has been ${status}. Notes: ${approval_notes || "None"}`,
      "leave"
    );

    return res.json({ message: `Leave request ${status} successfully.` });
  } catch (fallbackError) {
    console.error("updateLeaveStatus fallback error:", fallbackError);
    return res.status(500).json({ message: "Failed to update leave request status." });
  }
};
