const fs = require("fs").promises;

const pool = require("./__mocks__/database");
const { mockRes, mockReq } = require("./helpers");
const employeeController = require("../employeeController");

describe("employeeController.createEmployee", () => {
  it("returns 400 when name, email, or department_id is missing", async () => {
    const res = mockRes();

    await employeeController.createEmployee(mockReq({ body: { name: "A" } }), res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: "Name, email, and department are required.",
    });
    expect(pool.query).not.toHaveBeenCalled();
  });

  it("inserts an employee and returns the new id", async () => {
    pool.query.mockResolvedValueOnce([{ insertId: 10 }]);
    const res = mockRes();
    const req = mockReq({
      body: { name: "Alice", email: "a@b.com", department_id: 2 },
    });

    await employeeController.createEmployee(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      message: "Employee created successfully.",
      employeeId: 10,
    });
  });

  it("inserts skills and documents when provided", async () => {
    pool.query
      .mockResolvedValueOnce([{ insertId: 11 }]) // employee insert
      .mockResolvedValueOnce([{}]) // skills insert
      .mockResolvedValueOnce([{}]); // documents insert
    const res = mockRes();
    const req = mockReq({
      body: { name: "Bob", email: "b@b.com", department_id: 1, skill_ids: [1, 2] },
      files: { documents: [{ originalname: "cv.pdf", path: "/tmp/cv.pdf" }] },
    });

    await employeeController.createEmployee(req, res);

    expect(pool.query).toHaveBeenCalledTimes(3);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it("returns 500 when the database insert throws", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    const res = mockRes();

    await employeeController.createEmployee(
      mockReq({ body: { name: "C", email: "c@b.com", department_id: 1 } }),
      res
    );

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: "Failed to create employee." });
  });
});

describe("employeeController.getEmployees", () => {
  it("returns the rows from the database", async () => {
    const rows = [{ id: 1, name: "Alice" }];
    pool.query.mockResolvedValueOnce([rows]);
    const res = mockRes();

    await employeeController.getEmployees(mockReq(), res);

    expect(res.json).toHaveBeenCalledWith(rows);
  });
});

describe("employeeController.getEmployeeById", () => {
  it("returns 404 when the employee is not found", async () => {
    pool.query.mockResolvedValueOnce([[undefined]]);
    const res = mockRes();

    await employeeController.getEmployeeById(mockReq({ params: { id: "1" } }), res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Employee not found." });
  });

  it("returns the employee together with its documents", async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 1, name: "Alice" }]]) // employee
      .mockResolvedValueOnce([[{ id: 5, file_name: "cv.pdf" }]]); // documents
    const res = mockRes();

    await employeeController.getEmployeeById(mockReq({ params: { id: "1" } }), res);

    expect(res.json).toHaveBeenCalledWith({
      id: 1,
      name: "Alice",
      documents: [{ id: 5, file_name: "cv.pdf" }],
    });
  });
});

describe("employeeController.updateEmployee", () => {
  it("returns 404 when the employee does not exist", async () => {
    pool.query.mockResolvedValueOnce([[]]);
    const res = mockRes();

    await employeeController.updateEmployee(
      mockReq({ params: { id: "1" }, body: { name: "A" } }),
      res
    );

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Employee not found." });
  });

  it("updates the employee successfully", async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 1 }]]) // existing lookup
      .mockResolvedValueOnce([{}]); // update
    const res = mockRes();

    await employeeController.updateEmployee(
      mockReq({ params: { id: "1" }, body: { name: "Alice", email: "a@b.com" } }),
      res
    );

    expect(res.json).toHaveBeenCalledWith({ message: "Employee updated successfully." });
  });

  it("returns 500 when the update query throws", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    const res = mockRes();

    await employeeController.updateEmployee(
      mockReq({ params: { id: "1" }, body: {} }),
      res
    );

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: "Failed to update employee." });
  });
});

describe("employeeController.deleteEmployee", () => {
  it("returns 404 when nothing was deleted", async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 0 }]);
    const res = mockRes();

    await employeeController.deleteEmployee(mockReq({ params: { id: "1" } }), res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Employee not found." });
  });

  it("deletes the employee successfully", async () => {
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);
    const res = mockRes();

    await employeeController.deleteEmployee(mockReq({ params: { id: "1" } }), res);

    expect(res.json).toHaveBeenCalledWith({ message: "Employee deleted successfully." });
  });

  it("returns 500 when the delete query throws", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    const res = mockRes();

    await employeeController.deleteEmployee(mockReq({ params: { id: "1" } }), res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe("employeeController.getStatistics", () => {
  it("aggregates counts from the database", async () => {
    pool.query
      .mockResolvedValueOnce([[{ totalEmployees: 12 }]])
      .mockResolvedValueOnce([[{ totalDepartments: 4 }]])
      .mockResolvedValueOnce([[{ totalSkills: 9 }]]);
    const res = mockRes();

    await employeeController.getStatistics(mockReq(), res);

    expect(res.json).toHaveBeenCalledWith({
      totalEmployees: 12,
      totalDepartments: 4,
      totalSkills: 9,
    });
  });

  it("falls back to file lengths when the database fails", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest
      .spyOn(fs, "readFile")
      .mockResolvedValueOnce(JSON.stringify([{ id: 1 }, { id: 2 }])) // employees
      .mockResolvedValueOnce(JSON.stringify([{ id: 1 }])) // departments
      .mockResolvedValueOnce(JSON.stringify([])); // skills
    const res = mockRes();

    await employeeController.getStatistics(mockReq(), res);

    expect(res.json).toHaveBeenCalledWith({
      totalEmployees: 2,
      totalDepartments: 1,
      totalSkills: 0,
    });
  });
});

describe("employeeController.saveEmployeeProfile", () => {
  it("returns 400 when required profile fields are missing", async () => {
    const res = mockRes();

    await employeeController.saveEmployeeProfile(
      mockReq({ body: { name: "A" }, user: { id: 1 } }),
      res
    );

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "All fields are required." });
  });

  it("saves the profile to the database", async () => {
    pool.query.mockResolvedValueOnce([{}]);
    const res = mockRes();
    const req = mockReq({
      user: { id: 3 },
      body: {
        name: "Alice",
        email: "a@b.com",
        employmentId: "E1",
        joiningDate: "2024-01-01",
      },
    });

    await employeeController.saveEmployeeProfile(req, res);

    expect(res.json).toHaveBeenCalledWith({ message: "Profile saved successfully." });
  });

  it("falls back to file storage when the database save fails", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest.spyOn(fs, "readFile").mockResolvedValue("[]");
    jest.spyOn(fs, "mkdir").mockResolvedValue();
    const writeSpy = jest.spyOn(fs, "writeFile").mockResolvedValue();
    const res = mockRes();
    const req = mockReq({
      user: { id: 3 },
      body: {
        name: "Alice",
        email: "a@b.com",
        employmentId: "E1",
        joiningDate: "2024-01-01",
      },
    });

    await employeeController.saveEmployeeProfile(req, res);

    const written = JSON.parse(writeSpy.mock.calls[0][1]);
    expect(written[0]).toMatchObject({ userId: 3, name: "Alice", employmentId: "E1" });
    expect(res.json).toHaveBeenCalledWith({ message: "Profile saved successfully." });
  });
});
