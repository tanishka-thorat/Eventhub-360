const fs = require("fs").promises;

const pool = require("./__mocks__/database");
const { mockRes, mockReq } = require("./helpers");

// The leave controller logs audit entries and sends notifications as side
// effects. Mock those collaborators so tests stay focused on leave logic.
jest.mock("../auditLogController");
jest.mock("../notificationController");

const leaveController = require("../leaveController");

function mockConnection() {
  return {
    query: jest.fn(),
    beginTransaction: jest.fn().mockResolvedValue(),
    commit: jest.fn().mockResolvedValue(),
    rollback: jest.fn().mockResolvedValue(),
    release: jest.fn(),
  };
}

describe("leaveController.getLeaveTypes", () => {
  it("returns active leave types from the database", async () => {
    const rows = [{ id: 1, name: "Annual", active: 1 }];
    pool.query.mockResolvedValueOnce([rows]);
    const res = mockRes();

    await leaveController.getLeaveTypes(mockReq(), res);

    expect(res.json).toHaveBeenCalledWith(rows);
  });

  it("falls back to defaults when the database returns no rows", async () => {
    pool.query.mockResolvedValueOnce([[]]);
    jest.spyOn(fs, "readFile").mockResolvedValue("[]");
    jest.spyOn(fs, "mkdir").mockResolvedValue();
    jest.spyOn(fs, "writeFile").mockResolvedValue();
    const res = mockRes();

    await leaveController.getLeaveTypes(mockReq(), res);

    const payload = res.json.mock.calls[0][0];
    expect(Array.isArray(payload)).toBe(true);
    expect(payload.length).toBeGreaterThan(0);
  });
});

describe("leaveController.getLeaveBalance", () => {
  it("returns 401 when the user is not authenticated", async () => {
    const res = mockRes();

    await leaveController.getLeaveBalance(mockReq({ user: {} }), res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Unauthorized" });
  });

  it("returns balances from the database", async () => {
    const rows = [{ leave_type_id: 1, remaining_days: 10 }];
    pool.query.mockResolvedValueOnce([rows]);
    const res = mockRes();

    await leaveController.getLeaveBalance(mockReq({ user: { id: 3 } }), res);

    expect(res.json).toHaveBeenCalledWith(rows);
  });
});

describe("leaveController.applyLeave", () => {
  it("returns 400 when required fields are missing", async () => {
    const res = mockRes();

    await leaveController.applyLeave(mockReq({ user: { id: 1 }, body: {} }), res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "Missing required leave request fields." });
  });

  it("returns 400 when requested days is not a positive number", async () => {
    const res = mockRes();
    const req = mockReq({
      user: { id: 1 },
      body: {
        leave_type_id: 1,
        start_date: "2024-01-01",
        end_date: "2024-01-02",
        requested_days: -1,
      },
    });

    await leaveController.applyLeave(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "Requested days must be a positive number." });
  });

  it("submits a leave request and deducts the balance on success", async () => {
    const conn = mockConnection();
    conn.query
      .mockResolvedValueOnce([[{ id: 1, entitlement_days: 20, used_days: 0, remaining_days: 20 }]]) // balance FOR UPDATE
      .mockResolvedValueOnce([{}]) // update balance
      .mockResolvedValueOnce([{ insertId: 55 }]); // insert request
    pool.getConnection.mockResolvedValueOnce(conn);

    const res = mockRes();
    const req = mockReq({
      user: { id: 1 },
      body: {
        leave_type_id: 1,
        start_date: "2024-01-01",
        end_date: "2024-01-03",
        requested_days: 3,
      },
    });

    await leaveController.applyLeave(req, res);

    expect(conn.commit).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      message: "Leave request submitted successfully.",
      leaveRequestId: 55,
    });
  });

  it("returns 400 when the remaining balance is insufficient", async () => {
    const conn = mockConnection();
    conn.query.mockResolvedValueOnce([
      [{ id: 1, entitlement_days: 20, used_days: 19, remaining_days: 1 }],
    ]);
    pool.getConnection.mockResolvedValueOnce(conn);

    const res = mockRes();
    const req = mockReq({
      user: { id: 1 },
      body: {
        leave_type_id: 1,
        start_date: "2024-01-01",
        end_date: "2024-01-05",
        requested_days: 5,
      },
    });

    await leaveController.applyLeave(req, res);

    expect(conn.rollback).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: "Insufficient leave balance for this leave type.",
    });
  });
});

describe("leaveController.getLeaveRequestsForApproval", () => {
  it("returns pending requests from the database", async () => {
    const rows = [{ leave_request_id: 1, status: "pending" }];
    pool.query.mockResolvedValueOnce([rows]);
    const res = mockRes();

    await leaveController.getLeaveRequestsForApproval(mockReq(), res);

    expect(res.json).toHaveBeenCalledWith(rows);
  });
});

describe("leaveController.updateLeaveStatus", () => {
  it("returns 401 when the reviewer is not authenticated", async () => {
    const res = mockRes();

    await leaveController.updateLeaveStatus(
      mockReq({ user: {}, params: { id: "1" }, body: { status: "approved" } }),
      res
    );

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("returns 400 for an invalid status", async () => {
    const res = mockRes();

    await leaveController.updateLeaveStatus(
      mockReq({ user: { id: 2 }, params: { id: "1" }, body: { status: "maybe" } }),
      res
    );

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: "Invalid status. Use approved, rejected, or cancelled.",
    });
  });

  it("returns 404 when the leave request does not exist", async () => {
    const conn = mockConnection();
    conn.query.mockResolvedValueOnce([[]]); // request lookup
    pool.getConnection.mockResolvedValueOnce(conn);
    const res = mockRes();

    await leaveController.updateLeaveStatus(
      mockReq({ user: { id: 2 }, params: { id: "1" }, body: { status: "approved" } }),
      res
    );

    expect(conn.rollback).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Leave request not found." });
  });

  it("approves a pending leave request", async () => {
    const conn = mockConnection();
    conn.query
      .mockResolvedValueOnce([[{ id: 1, status: "pending", employee_id: 9, requested_days: 2, start_date: "2024-01-01" }]]) // lookup
      .mockResolvedValueOnce([{}]); // update request status
    pool.getConnection.mockResolvedValueOnce(conn);
    const res = mockRes();

    await leaveController.updateLeaveStatus(
      mockReq({ user: { id: 2 }, params: { id: "1" }, body: { status: "approved" } }),
      res
    );

    expect(conn.commit).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({ message: "Leave request approved successfully." });
  });

  it("rejects a request and restores the leave balance", async () => {
    const conn = mockConnection();
    conn.query
      .mockResolvedValueOnce([[{ id: 1, status: "pending", employee_id: 9, leave_type_id: 1, requested_days: 2, start_date: "2024-01-01" }]]) // lookup
      .mockResolvedValueOnce([[{ id: 5, used_days: 5, remaining_days: 15 }]]) // balance FOR UPDATE
      .mockResolvedValueOnce([{}]) // update balance
      .mockResolvedValueOnce([{}]); // update request
    pool.getConnection.mockResolvedValueOnce(conn);
    const res = mockRes();

    await leaveController.updateLeaveStatus(
      mockReq({ user: { id: 2 }, params: { id: "1" }, body: { status: "rejected" } }),
      res
    );

    expect(conn.commit).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({ message: "Leave request rejected successfully." });
  });
});
