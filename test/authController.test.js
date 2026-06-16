const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs").promises;

const pool = require("./__mocks__/database");
const { mockRes, mockReq } = require("./helpers");
const authController = require("../authController");

describe("authController.signup", () => {
  it("returns 400 when name, email, or password is missing", async () => {
    const req = mockReq({ body: { email: "a@b.com", password: "secret" } });
    const res = mockRes();

    await authController.signup(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: "Name, email, and password are required.",
    });
    expect(pool.query).not.toHaveBeenCalled();
  });

  it("returns 409 when the email already exists in the database", async () => {
    pool.query.mockResolvedValueOnce([[{ id: 1 }]]);
    const req = mockReq({ body: { name: "A", email: "a@b.com", password: "pw" } });
    const res = mockRes();

    await authController.signup(req, res);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ message: "Email is already registered." });
  });

  it("creates a user and returns a signed token on success", async () => {
    pool.query
      .mockResolvedValueOnce([[]]) // no existing user
      .mockResolvedValueOnce([{ insertId: 42 }]); // insert result
    jest.spyOn(bcrypt, "hash").mockResolvedValue("hashed-pw");
    jest.spyOn(jwt, "sign").mockReturnValue("signed-token");

    const req = mockReq({
      body: { name: "Alice", email: "alice@b.com", password: "pw", role: "admin" },
    });
    const res = mockRes();

    await authController.signup(req, res);

    expect(bcrypt.hash).toHaveBeenCalledWith("pw", 10);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      message: "Signup successful",
      token: "signed-token",
      user: { id: 42, name: "Alice", email: "alice@b.com", role: "admin" },
    });
  });

  it("defaults role to employee when not provided", async () => {
    pool.query.mockResolvedValueOnce([[]]).mockResolvedValueOnce([{ insertId: 7 }]);
    jest.spyOn(bcrypt, "hash").mockResolvedValue("hashed-pw");
    jest.spyOn(jwt, "sign").mockReturnValue("token");

    const req = mockReq({ body: { name: "Bob", email: "bob@b.com", password: "pw" } });
    const res = mockRes();

    await authController.signup(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ user: expect.objectContaining({ role: "employee" }) })
    );
  });

  it("falls back to file storage when the database query throws", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest.spyOn(fs, "readFile").mockResolvedValue("[]");
    jest.spyOn(fs, "mkdir").mockResolvedValue();
    jest.spyOn(fs, "writeFile").mockResolvedValue();
    jest.spyOn(bcrypt, "hash").mockResolvedValue("hashed-pw");
    jest.spyOn(jwt, "sign").mockReturnValue("file-token");

    const req = mockReq({ body: { name: "Carol", email: "carol@b.com", password: "pw" } });
    const res = mockRes();

    await authController.signup(req, res);

    expect(fs.writeFile).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Signup successful", token: "file-token" })
    );
  });

  it("returns 409 from file fallback when email already exists in file", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest
      .spyOn(fs, "readFile")
      .mockResolvedValue(JSON.stringify([{ email: "dup@b.com", password_hash: "x" }]));

    const req = mockReq({ body: { name: "Dan", email: "dup@b.com", password: "pw" } });
    const res = mockRes();

    await authController.signup(req, res);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ message: "Email is already registered." });
  });
});

describe("authController.login", () => {
  it("returns 400 when email or password is missing", async () => {
    const req = mockReq({ body: { email: "a@b.com" } });
    const res = mockRes();

    await authController.login(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "Email and password are required." });
  });

  it("returns 401 when no user matches the email", async () => {
    pool.query.mockResolvedValueOnce([[]]);
    const req = mockReq({ body: { email: "a@b.com", password: "pw" } });
    const res = mockRes();

    await authController.login(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Invalid email or password." });
  });

  it("returns 401 when the password does not match", async () => {
    pool.query.mockResolvedValueOnce([[{ id: 1, name: "A", email: "a@b.com", password_hash: "h" }]]);
    jest.spyOn(bcrypt, "compare").mockResolvedValue(false);

    const req = mockReq({ body: { email: "a@b.com", password: "wrong" } });
    const res = mockRes();

    await authController.login(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Invalid email or password." });
  });

  it("returns a token and user payload on successful login", async () => {
    pool.query.mockResolvedValueOnce([[{ id: 5, name: "Eve", email: "eve@b.com", password_hash: "h" }]]);
    jest.spyOn(bcrypt, "compare").mockResolvedValue(true);
    jest.spyOn(jwt, "sign").mockReturnValue("login-token");

    const req = mockReq({ body: { email: "eve@b.com", password: "pw" } });
    const res = mockRes();

    await authController.login(req, res);

    expect(res.json).toHaveBeenCalledWith({
      message: "Login successful",
      token: "login-token",
      user: { id: 5, name: "Eve", email: "eve@b.com", role: "employee" },
    });
  });

  it("falls back to file storage and logs in when the database query throws", async () => {
    pool.query.mockRejectedValueOnce(new Error("db down"));
    jest
      .spyOn(fs, "readFile")
      .mockResolvedValue(
        JSON.stringify([{ id: 9, name: "Finn", email: "finn@b.com", password_hash: "h" }])
      );
    jest.spyOn(bcrypt, "compare").mockResolvedValue(true);
    jest.spyOn(jwt, "sign").mockReturnValue("file-login-token");

    const req = mockReq({ body: { email: "finn@b.com", password: "pw" } });
    const res = mockRes();

    await authController.login(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Login successful", token: "file-login-token" })
    );
  });
});
