const fs = require("fs").promises;

const pool = require("./__mocks__/database");
const { mockRes, mockReq } = require("./helpers");
const masterController = require("../masterController");

describe("masterController.getDepartments", () => {
  it("returns rows from the database", async () => {
    const rows = [{ id: 1, name: "Engineering", description: null }];
    pool.query.mockResolvedValueOnce([rows]);
    const res = mockRes();

    await masterController.getDepartments(mockReq(), res);

    expect(res.json).toHaveBeenCalledWith(rows);
  });

  it("falls back to the JSON file when the database fails", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    const fallback = [{ id: 2, name: "HR" }];
    jest.spyOn(fs, "readFile").mockResolvedValue(JSON.stringify(fallback));
    const res = mockRes();

    await masterController.getDepartments(mockReq(), res);

    expect(res.json).toHaveBeenCalledWith(fallback);
  });
});

describe("masterController.getSkills", () => {
  it("returns rows from the database", async () => {
    const rows = [{ id: 1, name: "JavaScript", description: null }];
    pool.query.mockResolvedValueOnce([rows]);
    const res = mockRes();

    await masterController.getSkills(mockReq(), res);

    expect(res.json).toHaveBeenCalledWith(rows);
  });

  it("falls back to the JSON file when the database fails", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest.spyOn(fs, "readFile").mockResolvedValue(JSON.stringify([{ id: 3, name: "SQL" }]));
    const res = mockRes();

    await masterController.getSkills(mockReq(), res);

    expect(res.json).toHaveBeenCalledWith([{ id: 3, name: "SQL" }]);
  });
});

describe("masterController.createDepartment", () => {
  it("returns 400 when name is missing", async () => {
    const res = mockRes();

    await masterController.createDepartment(mockReq({ body: {} }), res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "Department name is required." });
    expect(pool.query).not.toHaveBeenCalled();
  });

  it("creates a department in the database", async () => {
    pool.query.mockResolvedValueOnce([{ insertId: 1 }]);
    const res = mockRes();

    await masterController.createDepartment(
      mockReq({ body: { name: "Finance", description: "Money" } }),
      res
    );

    expect(pool.query).toHaveBeenCalledWith(
      "INSERT INTO departments (name, description) VALUES (?, ?)",
      ["Finance", "Money"]
    );
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ message: "Department created successfully." });
  });

  it("falls back to the JSON file and assigns the next id when the database fails", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest.spyOn(fs, "readFile").mockResolvedValue(JSON.stringify([{ id: 4, name: "Ops" }]));
    jest.spyOn(fs, "mkdir").mockResolvedValue();
    const writeSpy = jest.spyOn(fs, "writeFile").mockResolvedValue();
    const res = mockRes();

    await masterController.createDepartment(mockReq({ body: { name: "Legal" } }), res);

    const written = JSON.parse(writeSpy.mock.calls[0][1]);
    expect(written).toContainEqual({ id: 5, name: "Legal", description: null });
    expect(res.status).toHaveBeenCalledWith(201);
  });
});

describe("masterController.createSkill", () => {
  it("returns 400 when name is missing", async () => {
    const res = mockRes();

    await masterController.createSkill(mockReq({ body: {} }), res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "Skill name is required." });
  });

  it("creates a skill in the database", async () => {
    pool.query.mockResolvedValueOnce([{ insertId: 1 }]);
    const res = mockRes();

    await masterController.createSkill(mockReq({ body: { name: "Go" } }), res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ message: "Skill created successfully." });
  });

  it("uses id 1 for the first skill in the empty file fallback", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest.spyOn(fs, "readFile").mockResolvedValue("[]");
    jest.spyOn(fs, "mkdir").mockResolvedValue();
    const writeSpy = jest.spyOn(fs, "writeFile").mockResolvedValue();
    const res = mockRes();

    await masterController.createSkill(mockReq({ body: { name: "Rust" } }), res);

    const written = JSON.parse(writeSpy.mock.calls[0][1]);
    expect(written).toContainEqual({ id: 1, name: "Rust", description: null });
  });
});
