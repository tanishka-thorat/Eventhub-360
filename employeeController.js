const pool = require("../config/database");

const parseSkillIds = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((item) => Number(item));
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch (_) {
      return value.split(",").map((item) => Number(item.trim())).filter(Boolean);
    }
  }
  return [];
};

exports.createEmployee = async (req, res) => {
  const {
    name,
    email,
    phone,
    department_id,
    position,
    salary,
    hire_date,
    skill_ids,
  } = req.body;

  if (!name || !email || !department_id) {
    return res.status(400).json({ message: "Name, email, and department are required." });
  }

  const profile_picture = req.files?.profile_picture?.[0]?.path || null;
  const resume_path = req.files?.resume?.[0]?.path || null;
  const documents = req.files?.documents || [];

  try {
    const [result] = await pool.query(
      `INSERT INTO employees (name, email, phone, department_id, position, salary, hire_date, profile_picture, resume_path)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, email, phone || null, department_id, position || null, salary || null, hire_date || null, profile_picture, resume_path]
    );

    const employeeId = result.insertId;
    const skills = parseSkillIds(skill_ids);

    if (skills.length) {
      const skillParams = skills.map((skillId) => [employeeId, skillId]);
      await pool.query(
        "INSERT INTO employee_skills (employee_id, skill_id) VALUES ?",
        [skillParams]
      );
    }

    if (documents.length) {
      const documentParams = documents.map((file) => [employeeId, file.originalname, file.path]);
      await pool.query(
        "INSERT INTO employee_documents (employee_id, file_name, file_path) VALUES ?",
        [documentParams]
      );
    }

    return res.status(201).json({ message: "Employee created successfully.", employeeId });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to create employee." });
  }
};

exports.getEmployees = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT e.id, e.name, e.email, e.phone, e.position, e.salary, e.hire_date,
        e.profile_picture, e.resume_path,
        d.id AS department_id, d.name AS department_name,
        GROUP_CONCAT(DISTINCT s.name ORDER BY s.name SEPARATOR ', ') AS skills
      FROM employees e
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN employee_skills es ON e.id = es.employee_id
      LEFT JOIN skills s ON es.skill_id = s.id
      GROUP BY e.id
      ORDER BY e.created_at DESC`
    );

    return res.json(rows);
  } catch (error) {
    console.error("DB getEmployees failed, trying file fallback:", error.message || error);
    try {
      const employees = await readJsonFile(EMPLOYEES_FILE);
      return res.json(employees);
    } catch (err) {
      console.error("File fallback getEmployees failed:", err);
      return res.status(500).json({ message: "Failed to fetch employees." });
    }
  }
};

exports.getEmployeeById = async (req, res) => {
  const { id } = req.params;

  try {
    const [[employee]] = await pool.query(
      `SELECT e.id, e.name, e.email, e.phone, e.position, e.salary, e.hire_date,
        e.profile_picture, e.resume_path,
        d.id AS department_id, d.name AS department_name,
        GROUP_CONCAT(DISTINCT s.id ORDER BY s.name SEPARATOR ',') AS skill_ids,
        GROUP_CONCAT(DISTINCT s.name ORDER BY s.name SEPARATOR ', ') AS skills
      FROM employees e
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN employee_skills es ON e.id = es.employee_id
      LEFT JOIN skills s ON es.skill_id = s.id
      WHERE e.id = ?
      GROUP BY e.id`,
      [id]
    );

    if (!employee) {
      return res.status(404).json({ message: "Employee not found." });
    }

    const [documents] = await pool.query(
      "SELECT id, document_type, file_name, file_path, uploaded_at FROM employee_documents WHERE employee_id = ?",
      [id]
    );

    return res.json({ ...employee, documents });
  } catch (error) {
    console.error("DB getEmployeeById failed, trying file fallback:", error.message || error);
    try {
      const employees = await readJsonFile(EMPLOYEES_FILE);
      const employee = employees.find((e) => e.id === Number(id));
      if (!employee) {
        return res.status(404).json({ message: "Employee not found." });
      }
      return res.json({ ...employee, documents: [] });
    } catch (err) {
      console.error("File fallback getEmployeeById failed:", err);
      return res.status(500).json({ message: "Failed to fetch employee." });
    }
  }
};

exports.updateEmployee = async (req, res) => {
  const { id } = req.params;
  const {
    name,
    email,
    phone,
    department_id,
    position,
    salary,
    hire_date,
    skill_ids,
  } = req.body;

  const profile_picture = req.files?.profile_picture?.[0]?.path;
  const resume_path = req.files?.resume?.[0]?.path;
  const documents = req.files?.documents || [];

  try {
    const [existing] = await pool.query("SELECT id FROM employees WHERE id = ?", [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: "Employee not found." });
    }

    await pool.query(
      `UPDATE employees SET name = ?, email = ?, phone = ?, department_id = ?, position = ?, salary = ?, hire_date = ?,
        profile_picture = COALESCE(?, profile_picture), resume_path = COALESCE(?, resume_path), updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [name || null, email || null, phone || null, department_id || null, position || null, salary || null, hire_date || null, profile_picture || null, resume_path || null, id]
    );

    const skills = parseSkillIds(skill_ids);
    if (skills.length) {
      await pool.query("DELETE FROM employee_skills WHERE employee_id = ?", [id]);
      const skillParams = skills.map((skillId) => [id, skillId]);
      await pool.query("INSERT INTO employee_skills (employee_id, skill_id) VALUES ?", [skillParams]);
    }

    if (documents.length) {
      const documentParams = documents.map((file) => [id, file.originalname, file.path]);
      await pool.query("INSERT INTO employee_documents (employee_id, file_name, file_path) VALUES ?", [documentParams]);
    }

    return res.json({ message: "Employee updated successfully." });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to update employee." });
  }
};

exports.deleteEmployee = async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await pool.query("DELETE FROM employees WHERE id = ?", [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Employee not found." });
    }
    return res.json({ message: "Employee deleted successfully." });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to delete employee." });
  }
};

const fs = require("fs").promises;
const path = require("path");
const EMPLOYEES_FILE = path.join(__dirname, "..", "data", "employees.json");
const DEPARTMENTS_FILE = path.join(__dirname, "..", "data", "departments.json");
const SKILLS_FILE = path.join(__dirname, "..", "data", "skills.json");

async function readJsonFile(filePath) {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw || "[]");
  } catch (err) {
    return [];
  }
}

exports.getStatistics = async (req, res) => {
  try {
    const [[employeeCount]] = await pool.query("SELECT COUNT(*) AS totalEmployees FROM employees");
    const [[departmentCount]] = await pool.query("SELECT COUNT(*) AS totalDepartments FROM departments");
    const [[skillCount]] = await pool.query("SELECT COUNT(*) AS totalSkills FROM skills");

    return res.json({
      totalEmployees: employeeCount.totalEmployees,
      totalDepartments: departmentCount.totalDepartments,
      totalSkills: skillCount.totalSkills,
    });
  } catch (error) {
    console.error("DB statistics query failed, trying file fallback:", error.message || error);
    try {
      const employees = await readJsonFile(EMPLOYEES_FILE);
      const departments = await readJsonFile(DEPARTMENTS_FILE);
      const skills = await readJsonFile(SKILLS_FILE);

      return res.json({
        totalEmployees: employees.length,
        totalDepartments: departments.length,
        totalSkills: skills.length,
      });
    } catch (err) {
      console.error("File fallback statistics failed:", err);
      return res.status(500).json({ message: "Failed to load dashboard statistics." });
    }
  }
};

const PROFILES_FILE = path.join(__dirname, "..", "data", "profiles.json");

async function writeJsonFile(filePath, data) {
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to write file:", err);
    throw err;
  }
}

exports.saveEmployeeProfile = async (req, res) => {
  const { name, email, employmentId, joiningDate } = req.body;
  const userId = req.user.id;

  if (!name || !email || !employmentId || !joiningDate) {
    return res.status(400).json({ message: "All fields are required." });
  }

  const profileImagePath = req.files?.profileImage?.[0]?.path || null;
  const cvImagePath = req.files?.cvImage?.[0]?.path || null;

  try {
    // Try to save to database first
    await pool.query(
      `INSERT INTO user_profiles (user_id, name, email, employment_id, joining_date, profile_image, cv_image) 
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = ?, email = ?, employment_id = ?, joining_date = ?, profile_image = COALESCE(?, profile_image), cv_image = COALESCE(?, cv_image)`,
      [userId, name, email, employmentId, joiningDate, profileImagePath, cvImagePath, name, email, employmentId, joiningDate, profileImagePath, cvImagePath]
    );

    return res.json({ message: "Profile saved successfully." });
  } catch (error) {
    console.error("DB profile save failed, using file fallback:", error.message || error);
    try {
      // Fallback to file storage
      const profiles = await readJsonFile(PROFILES_FILE);
      const existingIndex = profiles.findIndex((p) => p.userId === userId);
      const profileData = {
        userId,
        name,
        email,
        employmentId,
        joiningDate,
        profileImage: profileImagePath,
        cvImage: cvImagePath,
        updatedAt: new Date().toISOString(),
      };

      if (existingIndex >= 0) {
        profiles[existingIndex] = profileData;
      } else {
        profiles.push(profileData);
      }

      await writeJsonFile(PROFILES_FILE, profiles);
      return res.json({ message: "Profile saved successfully." });
    } catch (err) {
      console.error("File fallback profile save failed:", err);
      return res.status(500).json({ message: "Failed to save profile." });
    }
  }
};
