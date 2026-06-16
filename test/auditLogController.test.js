const fs = require("fs").promises;

const pool = require("./__mocks__/database");
const { mockRes, mockReq } = require("./helpers");
const auditLogController = require("../auditLogController");

describe("auditLogController.logAuditAction", () => {
  it("inserts an audit log row into the database", async () => {
    // First query resolves the user name lookup, second performs the insert.
    pool.query
      .mockResolvedValueOnce([[{ name: "Alice" }]])
      .mockResolvedValueOnce([{ insertId: 1 }]);

    await auditLogController.logAuditAction(
      "leave_applied",
      null,
      { days: 2 },
      5,
      "Applied for leave"
    );

    expect(pool.query).toHaveBeenLastCalledWith(
      expect.stringContaining("INSERT INTO audit_logs"),
      ["leave_applied", null, JSON.stringify({ days: 2 }), 5, "Applied for leave"]
    );
  });

  it("falls back to the JSON file when the insert fails", async () => {
    // user name lookup fails, insert fails -> file fallback.
    pool.query.mockRejectedValue(new Error("db down"));
    jest.spyOn(fs, "readFile").mockResolvedValue("[]");
    jest.spyOn(fs, "mkdir").mockResolvedValue();
    const writeSpy = jest.spyOn(fs, "writeFile").mockResolvedValue();

    await auditLogController.logAuditAction("asset_created", null, { id: 1 }, 9, "Created asset");

    const written = JSON.parse(writeSpy.mock.calls[0][1]);
    expect(written[0]).toMatchObject({
      id: 1,
      action_type: "asset_created",
      performed_by: 9,
      performed_by_name: "User 9",
      description: "Created asset",
    });
  });
});

describe("auditLogController.getAuditLogs", () => {
  it("returns logs and parses JSON string columns", async () => {
    const rows = [
      {
        id: 1,
        action_type: "leave_applied",
        old_values: null,
        new_values: '{"days":2}',
        performed_by: 5,
        performed_by_name: "Alice",
        description: "x",
        created_at: "2024-01-01",
      },
    ];
    pool.query.mockResolvedValueOnce([rows]);
    const res = mockRes();

    await auditLogController.getAuditLogs(mockReq(), res);

    expect(res.json).toHaveBeenCalledWith([
      expect.objectContaining({ new_values: { days: 2 }, old_values: null }),
    ]);
  });

  it("falls back to the JSON file sorted by created_at desc", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest.spyOn(fs, "readFile").mockResolvedValue(
      JSON.stringify([
        { id: 1, created_at: "2024-01-01" },
        { id: 2, created_at: "2024-03-01" },
      ])
    );
    const res = mockRes();

    await auditLogController.getAuditLogs(mockReq(), res);

    const payload = res.json.mock.calls[0][0];
    expect(payload.map((l) => l.id)).toEqual([2, 1]);
  });

  it("returns an empty list from the fallback when the file is missing (ENOENT)", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest
      .spyOn(fs, "readFile")
      .mockRejectedValue(Object.assign(new Error("missing"), { code: "ENOENT" }));
    const res = mockRes();

    await auditLogController.getAuditLogs(mockReq(), res);

    expect(res.json).toHaveBeenCalledWith([]);
  });
});
