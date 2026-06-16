const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/database");
const fs = require("fs").promises;
const path = require("path");
const USERS_FILE = path.join(__dirname, "..", "data", "users.json");
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error(
    "FATAL: JWT_SECRET environment variable is not set. " +
    "Refusing to start with an insecure default. " +
    "Set JWT_SECRET to a strong random value (e.g. `openssl rand -base64 48`)."
  );
}

async function readUsersFile() {
  try {
    const raw = await fs.readFile(USERS_FILE, "utf8");
    return JSON.parse(raw || "[]");
  } catch (err) {
    return [];
  }
}

async function writeUsersFile(users) {
  try {
    await fs.mkdir(path.dirname(USERS_FILE), { recursive: true });
    await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to write users file:", err);
  }
}

exports.signup = async (req, res) => {
  const { name, email, password } = req.body;
  const userRole = "employee";

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email, and password are required." });
  }

  // Try DB first, fallback to file storage on error
  try {
    const [existing] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: "Email is already registered." });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [name, email, password_hash]
    );

    const token = jwt.sign(
      { id: result.insertId, email, role: userRole },
      JWT_SECRET,
      { expiresIn: "8h" }
    );

    return res.status(201).json({
      message: "Signup successful",
      token,
      user: { id: result.insertId, name, email, role: userRole },
    });
  } catch (error) {
    console.error("DB signup failed, falling back to file storage:", error.message || error);
    // Fallback file storage
    try {
      const users = await readUsersFile();
      if (users.find((u) => u.email === email)) {
        return res.status(409).json({ message: "Email is already registered." });
      }
      const password_hash = await bcrypt.hash(password, 10);
      const newUser = { id: Date.now(), name, email, password_hash, role: userRole };
      users.push(newUser);
      await writeUsersFile(users);

      const token = jwt.sign(
        { id: newUser.id, email: newUser.email, role: userRole },
        JWT_SECRET,
        { expiresIn: "8h" }
      );
      return res.status(201).json({
        message: "Signup successful",
        token,
        user: { id: newUser.id, name: newUser.name, email: newUser.email, role: userRole },
      });
    } catch (err) {
      console.error("File fallback signup failed:", err);
      return res.status(500).json({ message: "Server error during signup." });
    }
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required." });
  }

  // Try DB first, fallback to file storage on error
  try {
    const [rows] = await pool.query(
      "SELECT id, name, email, password_hash FROM users WHERE email = ?",
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role || "employee" },
      JWT_SECRET,
      { expiresIn: "8h" }
    );

    return res.json({
      message: "Login successful",
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role || "employee" },
    });
  } catch (error) {
    console.error("DB login failed, trying file fallback:", error.message || error);
    try {
      const users = await readUsersFile();
      const user = users.find((u) => u.email === email);
      if (!user) return res.status(401).json({ message: "Invalid email or password." });
      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) return res.status(401).json({ message: "Invalid email or password." });
      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role || "employee" },
        JWT_SECRET,
        { expiresIn: "8h" }
      );
      return res.json({
        message: "Login successful",
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role || "employee" },
      });
    } catch (err) {
      console.error("File fallback login failed:", err);
      return res.status(500).json({ message: "Server error during login." });
    }
  }
};
