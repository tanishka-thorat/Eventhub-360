const fs = require("fs").promises;

const pool = require("./__mocks__/database");
const { mockRes, mockReq } = require("./helpers");

// Side-effect collaborators are mocked so tests focus on asset logic.
jest.mock("../auditLogController");
jest.mock("../notificationController");

const assetController = require("../assetController");

describe("assetController.getAssetCategories", () => {
  it("returns categories from the database", async () => {
    const rows = [{ id: 1, name: "Laptop", active: 1 }];
    pool.query.mockResolvedValueOnce([rows]);
    const res = mockRes();

    await assetController.getAssetCategories(mockReq(), res);

    expect(res.json).toHaveBeenCalledWith(rows);
  });

  it("falls back to active categories from the JSON file", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest.spyOn(fs, "readFile").mockResolvedValue(
      JSON.stringify([
        { id: 1, name: "Laptop", active: true },
        { id: 2, name: "Retired", active: false },
      ])
    );
    const res = mockRes();

    await assetController.getAssetCategories(mockReq(), res);

    expect(res.json).toHaveBeenCalledWith([{ id: 1, name: "Laptop", active: true }]);
  });
});

describe("assetController.createAssetCategory", () => {
  it("returns 400 when name is missing", async () => {
    const res = mockRes();

    await assetController.createAssetCategory(mockReq({ body: {} }), res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "Asset category name is required." });
  });

  it("creates a category in the database", async () => {
    pool.query.mockResolvedValueOnce([{ insertId: 7 }]);
    const res = mockRes();

    await assetController.createAssetCategory(mockReq({ body: { name: "Phone" } }), res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      message: "Asset category created successfully.",
      categoryId: 7,
    });
  });
});

describe("assetController.getAssets", () => {
  it("returns paginated assets from the database", async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 1, name: "MBP" }]]) // rows
      .mockResolvedValueOnce([[{ total: 1 }]]); // count
    const res = mockRes();

    await assetController.getAssets(mockReq({ query: { page: 1, limit: 20 } }), res);

    expect(res.json).toHaveBeenCalledWith({
      data: [{ id: 1, name: "MBP" }],
      total: 1,
      page: 1,
      limit: 20,
    });
  });
});

describe("assetController.getAssetById", () => {
  it("returns 404 when the asset is not found", async () => {
    pool.query.mockResolvedValueOnce([[]]);
    const res = mockRes();

    await assetController.getAssetById(mockReq({ params: { id: "1" } }), res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Asset not found." });
  });

  it("returns the asset row when found", async () => {
    pool.query.mockResolvedValueOnce([[{ id: 1, name: "MBP" }]]);
    const res = mockRes();

    await assetController.getAssetById(mockReq({ params: { id: "1" } }), res);

    expect(res.json).toHaveBeenCalledWith({ id: 1, name: "MBP" });
  });
});

describe("assetController.createAsset", () => {
  it("returns 400 when required fields are missing", async () => {
    const res = mockRes();

    await assetController.createAsset(mockReq({ body: { name: "MBP" } }), res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: "Asset ID, name, and category are required.",
    });
  });

  it("creates an asset and logs an audit entry", async () => {
    pool.query.mockResolvedValueOnce([{ insertId: 3 }]);
    const { logAuditAction } = require("../auditLogController");
    const res = mockRes();
    const req = mockReq({
      user: { id: 9 },
      body: { asset_id: "AST-1", name: "MBP", asset_category_id: 1 },
    });

    await assetController.createAsset(req, res);

    expect(logAuditAction).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      message: "Asset created successfully.",
      assetId: 3,
    });
  });
});

describe("assetController.updateAsset", () => {
  it("returns 404 when the asset to update is not found", async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);
    const res = mockRes();

    await assetController.updateAsset(
      mockReq({ params: { id: "1" }, user: { id: 1 }, body: { name: "X" } }),
      res
    );

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Asset not found." });
  });

  it("updates the asset successfully", async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);
    const res = mockRes();

    await assetController.updateAsset(
      mockReq({ params: { id: "1" }, user: { id: 1 }, body: { name: "X" } }),
      res
    );

    expect(res.json).toHaveBeenCalledWith({ message: "Asset updated successfully." });
  });

  it("updates via the file fallback when the database fails", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest
      .spyOn(fs, "readFile")
      .mockResolvedValue(JSON.stringify([{ id: 1, name: "Old", asset_category_id: 1 }]));
    jest.spyOn(fs, "mkdir").mockResolvedValue();
    const writeSpy = jest.spyOn(fs, "writeFile").mockResolvedValue();
    const res = mockRes();

    await assetController.updateAsset(
      mockReq({ params: { id: "1" }, user: { id: 1 }, body: { name: "New" } }),
      res
    );

    const written = JSON.parse(writeSpy.mock.calls[0][1]);
    expect(written[0].name).toBe("New");
    expect(res.json).toHaveBeenCalledWith({ message: "Asset updated successfully." });
  });
});

describe("assetController.deleteAsset", () => {
  it("returns 404 when nothing was deleted", async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);
    const res = mockRes();

    await assetController.deleteAsset(mockReq({ params: { id: "1" }, user: { id: 1 } }), res);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  it("deletes the asset successfully", async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);
    const res = mockRes();

    await assetController.deleteAsset(mockReq({ params: { id: "1" }, user: { id: 1 } }), res);

    expect(res.json).toHaveBeenCalledWith({ message: "Asset deleted successfully." });
  });
});

describe("assetController.assignAssetToEmployee", () => {
  it("returns 400 when asset or employee id is missing", async () => {
    const res = mockRes();

    await assetController.assignAssetToEmployee(
      mockReq({ user: { id: 1 }, body: { asset_id: 1 } }),
      res
    );

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "Asset ID and employee ID are required." });
  });

  it("returns 401 when the reviewer is not authenticated", async () => {
    const res = mockRes();

    await assetController.assignAssetToEmployee(
      mockReq({ user: {}, body: { asset_id: 1, employee_id: 2 } }),
      res
    );

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("returns 404 when the asset does not exist", async () => {
    pool.query
      .mockResolvedValueOnce([{}]) // START TRANSACTION
      .mockResolvedValueOnce([[]]) // asset lookup -> none
      .mockResolvedValueOnce([{}]); // ROLLBACK
    const res = mockRes();

    await assetController.assignAssetToEmployee(
      mockReq({ user: { id: 1 }, body: { asset_id: 1, employee_id: 2 } }),
      res
    );

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Asset not found." });
  });

  it("returns 400 when the asset is not available", async () => {
    pool.query
      .mockResolvedValueOnce([{}]) // START TRANSACTION
      .mockResolvedValueOnce([[{ status: "assigned" }]]) // asset lookup
      .mockResolvedValueOnce([{}]); // ROLLBACK
    const res = mockRes();

    await assetController.assignAssetToEmployee(
      mockReq({ user: { id: 1 }, body: { asset_id: 1, employee_id: 2 } }),
      res
    );

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "Asset is not available for assignment." });
  });

  it("assigns an available asset to an employee", async () => {
    pool.query
      .mockResolvedValueOnce([{}]) // START TRANSACTION
      .mockResolvedValueOnce([[{ status: "available" }]]) // asset lookup
      .mockResolvedValueOnce([{ insertId: 50 }]) // insert assignment
      .mockResolvedValueOnce([{}]) // update asset status
      .mockResolvedValueOnce([{}]); // COMMIT
    const res = mockRes();

    await assetController.assignAssetToEmployee(
      mockReq({ user: { id: 1 }, body: { asset_id: 1, employee_id: 2 } }),
      res
    );

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      message: "Asset assigned to employee successfully.",
      assignmentId: 50,
    });
  });
});

describe("assetController.returnAsset", () => {
  it("returns 400 when assignment id is missing", async () => {
    const res = mockRes();

    await assetController.returnAsset(mockReq({ user: { id: 1 }, body: {} }), res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "Assignment ID is required." });
  });

  it("returns 401 when the reviewer is not authenticated", async () => {
    const res = mockRes();

    await assetController.returnAsset(
      mockReq({ user: {}, body: { assignment_id: 1 } }),
      res
    );

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("returns the asset successfully", async () => {
    pool.query
      .mockResolvedValueOnce([{}]) // START TRANSACTION
      .mockResolvedValueOnce([[{ asset_id: 1, employee_id: 2 }]]) // active assignment lookup
      .mockResolvedValueOnce([{}]) // update assignment
      .mockResolvedValueOnce([{}]) // update asset
      .mockResolvedValueOnce([{}]); // COMMIT
    const res = mockRes();

    await assetController.returnAsset(
      mockReq({ user: { id: 1 }, body: { assignment_id: 5, return_condition: "good" } }),
      res
    );

    expect(res.json).toHaveBeenCalledWith({ message: "Asset returned successfully." });
  });
});

describe("assetController.getCurrentAssignments", () => {
  it("returns active assignments from the database", async () => {
    const rows = [{ id: 1, status: "active" }];
    pool.query.mockResolvedValueOnce([rows]);
    const res = mockRes();

    await assetController.getCurrentAssignments(mockReq(), res);

    expect(res.json).toHaveBeenCalledWith(rows);
  });

  it("builds active assignments from the JSON file fallback", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest
      .spyOn(fs, "readFile")
      .mockResolvedValueOnce(
        JSON.stringify([
          { id: 1, asset_id: 10, employee_id: 2, status: "active", assigned_date: "2024-01-01" },
          { id: 2, asset_id: 11, employee_id: 3, status: "returned", assigned_date: "2024-02-01" },
        ])
      ) // assignments
      .mockResolvedValueOnce(JSON.stringify([{ id: 10, name: "MBP", asset_category_id: 1 }])) // assets
      .mockResolvedValueOnce(JSON.stringify([{ id: 1, name: "Laptop" }])); // categories
    const res = mockRes();

    await assetController.getCurrentAssignments(mockReq(), res);

    const payload = res.json.mock.calls[0][0];
    expect(payload).toHaveLength(1);
    expect(payload[0]).toMatchObject({ id: 1, asset_name: "MBP", category_name: "Laptop" });
  });
});

describe("assetController.getEmployeeAssets", () => {
  it("returns an employee's assets from the database", async () => {
    const rows = [{ id: 1, asset_name: "MBP" }];
    pool.query.mockResolvedValueOnce([rows]);
    const res = mockRes();

    await assetController.getEmployeeAssets(mockReq({ params: { employee_id: "2" } }), res);

    expect(res.json).toHaveBeenCalledWith(rows);
  });

  it("filters assignments by employee id in the file fallback", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest
      .spyOn(fs, "readFile")
      .mockResolvedValueOnce(
        JSON.stringify([
          { id: 1, asset_id: 10, employee_id: 2, status: "active", assigned_date: "2024-01-01" },
          { id: 2, asset_id: 11, employee_id: 5, status: "active", assigned_date: "2024-02-01" },
        ])
      ) // assignments
      .mockResolvedValueOnce(JSON.stringify([{ id: 10, name: "MBP", asset_category_id: 1 }])) // assets
      .mockResolvedValueOnce(JSON.stringify([{ id: 1, name: "Laptop" }])); // categories
    const res = mockRes();

    await assetController.getEmployeeAssets(mockReq({ params: { employee_id: "2" } }), res);

    const payload = res.json.mock.calls[0][0];
    expect(payload).toHaveLength(1);
    expect(payload[0]).toMatchObject({ id: 1, asset_name: "MBP" });
  });
});

describe("assetController.getAssetStatusSummary", () => {
  it("returns the grouped status counts from the database", async () => {
    const rows = [{ status: "available", count: 3 }];
    pool.query.mockResolvedValueOnce([rows]);
    const res = mockRes();

    await assetController.getAssetStatusSummary(mockReq(), res);

    expect(res.json).toHaveBeenCalledWith(rows);
  });

  it("computes a status summary from the JSON file fallback", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest.spyOn(fs, "readFile").mockResolvedValue(
      JSON.stringify([
        { status: "available" },
        { status: "available" },
        { status: "assigned" },
      ])
    );
    const res = mockRes();

    await assetController.getAssetStatusSummary(mockReq(), res);

    expect(res.json).toHaveBeenCalledWith([
      { status: "available", count: 2 },
      { status: "assigned", count: 1 },
    ]);
  });
});
