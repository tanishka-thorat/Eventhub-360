const fs = require("fs").promises;

const pool = require("./__mocks__/database");
const { mockRes, mockReq } = require("./helpers");
const notificationController = require("../notificationController");

describe("notificationController.createNotification", () => {
  it("inserts a notification into the database", async () => {
    pool.query.mockResolvedValueOnce([{ insertId: 1 }]);

    await notificationController.createNotification(3, "Title", "Message", "leave");

    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO notifications"),
      [3, "Title", "Message", "leave"]
    );
  });

  it("defaults type to system", async () => {
    pool.query.mockResolvedValueOnce([{ insertId: 1 }]);

    await notificationController.createNotification(3, "Title", "Message");

    expect(pool.query).toHaveBeenCalledWith(expect.any(String), [3, "Title", "Message", "system"]);
  });

  it("falls back to the JSON file when the database fails", async () => {
    pool.query.mockRejectedValueOnce(new Error("no table"));
    jest.spyOn(fs, "readFile").mockResolvedValue("[]");
    jest.spyOn(fs, "mkdir").mockResolvedValue();
    const writeSpy = jest.spyOn(fs, "writeFile").mockResolvedValue();

    await notificationController.createNotification(3, "Title", "Message", "asset");

    const written = JSON.parse(writeSpy.mock.calls[0][1]);
    expect(written[0]).toMatchObject({
      id: 1,
      user_id: 3,
      title: "Title",
      message: "Message",
      type: "asset",
      is_read: false,
    });
  });
});

describe("notificationController.notifyRoles", () => {
  it("creates a notification for each user returned by the database", async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 1 }, { id: 2 }]]) // role lookup
      .mockResolvedValue([{ insertId: 1 }]); // createNotification inserts

    await notificationController.notifyRoles(["manager"], "T", "M", "leave");

    // 1 role lookup + 2 createNotification inserts.
    expect(pool.query).toHaveBeenCalledTimes(3);
  });

  it("falls back to file users when the database role lookup fails", async () => {
    pool.query.mockRejectedValue(new Error("db down"));
    jest
      .spyOn(fs, "readFile")
      .mockResolvedValue(
        JSON.stringify([
          { id: 1, role: "manager" },
          { id: 2, role: "employee" },
        ])
      );
    jest.spyOn(fs, "mkdir").mockResolvedValue();
    jest.spyOn(fs, "writeFile").mockResolvedValue();

    await notificationController.notifyRoles(["manager"], "T", "M");

    // writeFile is called once per matched user (only the manager).
    expect(fs.writeFile).toHaveBeenCalledTimes(1);
  });
});

describe("notificationController.getNotifications", () => {
  it("returns the user's notifications from the database", async () => {
    const rows = [{ id: 1, user_id: 7, title: "Hi" }];
    pool.query.mockResolvedValueOnce([rows]);
    const res = mockRes();

    await notificationController.getNotifications(mockReq({ user: { id: 7 } }), res);

    expect(res.json).toHaveBeenCalledWith(rows);
  });

  it("falls back to the JSON file filtered by user id", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest.spyOn(fs, "readFile").mockResolvedValue(
      JSON.stringify([
        { id: 1, user_id: 7, created_at: "2024-01-01" },
        { id: 2, user_id: 8, created_at: "2024-01-02" },
      ])
    );
    const res = mockRes();

    await notificationController.getNotifications(mockReq({ user: { id: 7 } }), res);

    expect(res.json).toHaveBeenCalledWith([
      expect.objectContaining({ id: 1, user_id: 7 }),
    ]);
  });
});

describe("notificationController.markAsRead", () => {
  it("marks a notification as read in the database", async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);
    const res = mockRes();

    await notificationController.markAsRead(
      mockReq({ params: { id: "1" }, user: { id: 7 } }),
      res
    );

    expect(res.json).toHaveBeenCalledWith({ message: "Notification marked as read." });
  });

  it("returns 404 from the file fallback when the notification is not found", async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);
    jest.spyOn(fs, "readFile").mockResolvedValue("[]");
    const res = mockRes();

    await notificationController.markAsRead(
      mockReq({ params: { id: "99" }, user: { id: 7 } }),
      res
    );

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Notification not found." });
  });

  it("marks as read via the file fallback when present in the file", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest
      .spyOn(fs, "readFile")
      .mockResolvedValue(JSON.stringify([{ id: 5, user_id: 7, is_read: false }]));
    jest.spyOn(fs, "mkdir").mockResolvedValue();
    const writeSpy = jest.spyOn(fs, "writeFile").mockResolvedValue();
    const res = mockRes();

    await notificationController.markAsRead(
      mockReq({ params: { id: "5" }, user: { id: 7 } }),
      res
    );

    const written = JSON.parse(writeSpy.mock.calls[0][1]);
    expect(written[0].is_read).toBe(true);
    expect(res.json).toHaveBeenCalledWith({ message: "Notification marked as read." });
  });
});
