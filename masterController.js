const pool = require("../config/database");
const fs = require("fs").promises;
const path = require("path");

const DEPARTMENTS_FILE = path.join(__dirname, "..", "data", "departments.json");
const SKILLS_FILE = path.join(__dirname, "..", "data", "skills.json");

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

exports.getDepartments = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT id, name, description FROM departments ORDER BY name ASC");
    return res.json(rows);
  } catch (error) {
    console.error("DB getDepartments failed, trying fallback:", error.message);
    try {
      const depts = await readJsonFile(DEPARTMENTS_FILE);
      return res.json(depts);
    } catch (fallbackError) {
      return res.status(500).json({ message: "Failed to fetch departments." });
    }
  }
};

exports.getSkills = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT id, name, description FROM skills ORDER BY name ASC");
    return res.json(rows);
  } catch (error) {
    console.error("DB getSkills failed, trying fallback:", error.message);
    try {
      const skills = await readJsonFile(SKILLS_FILE);
      return res.json(skills);
    } catch (fallbackError) {
      return res.status(500).json({ message: "Failed to fetch skills." });
    }
  }
};

exports.createDepartment = async (req, res) => {
  const { name, description } = req.body;
  if (!name) {
    return res.status(400).json({ message: "Department name is required." });
  }

  try {
    await pool.query("INSERT INTO departments (name, description) VALUES (?, ?)", [name, description || null]);
    return res.status(201).json({ message: "Department created successfully." });
  } catch (error) {
    console.error("DB createDepartment failed, trying fallback:", error.message);
    try {
      const depts = await readJsonFile(DEPARTMENTS_FILE);
      const newId = depts.length > 0 ? Math.max(...depts.map((d) => d.id)) + 1 : 1;
      depts.push({ id: newId, name, description: description || null });
      await writeJsonFile(DEPARTMENTS_FILE, depts);
      return res.status(201).json({ message: "Department created successfully." });
    } catch (fallbackError) {
      return res.status(500).json({ message: "Failed to create department." });
    }
  }
};

exports.createSkill = async (req, res) => {
  const { name, description } = req.body;
  if (!name) {
    return res.status(400).json({ message: "Skill name is required." });
  }

  try {
    await pool.query("INSERT INTO skills (name, description) VALUES (?, ?)", [name, description || null]);
    return res.status(201).json({ message: "Skill created successfully." });
  } catch (error) {
    console.error("DB createSkill failed, trying fallback:", error.message);
    try {
      const skills = await readJsonFile(SKILLS_FILE);
      const newId = skills.length > 0 ? Math.max(...skills.map((s) => s.id)) + 1 : 1;
      skills.push({ id: newId, name, description: description || null });
      await writeJsonFile(SKILLS_FILE, skills);
      return res.status(201).json({ message: "Skill created successfully." });
    } catch (fallbackError) {
      return res.status(500).json({ message: "Failed to create skill." });
    }
  }
};
