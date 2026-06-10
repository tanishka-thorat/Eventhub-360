const pool = require("../config/database");
const fs = require("fs").promises;
const path = require("path");

const { logAuditAction } = require("./auditLogController");
const { createNotification } = require("./notificationController");

const ASSET_CATEGORIES_FILE = path.join(__dirname, "..", "data", "assetCategories.json");
const ASSETS_FILE = path.join(__dirname, "..", "data", "assets.json");
const ASSET_ASSIGNMENTS_FILE = path.join(__dirname, "..", "data", "assetAssignments.json");

const defaultCategories = [
  { id: 1, name: "Laptop", description: "Computer laptops", depreciation_rate: 20.0, useful_life_years: 5, active: true },
  { id: 2, name: "Desktop", description: "Desktop computers", depreciation_rate: 20.0, useful_life_years: 5, active: true },
  { id: 3, name: "Monitor", description: "Display monitors", depreciation_rate: 15.0, useful_life_years: 6, active: true },
  { id: 4, name: "Keyboard & Mouse", description: "Input devices", depreciation_rate: 25.0, useful_life_years: 4, active: true },
  { id: 5, name: "Furniture", description: "Office furniture", depreciation_rate: 10.0, useful_life_years: 10, active: true },
];

const defaultAssets = [];
const defaultAssignments = [];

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

// Asset Category Controllers

exports.getAssetCategories = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, description, depreciation_rate, useful_life_years, active
       FROM asset_categories
       WHERE active = 1
       ORDER BY name`
    );
    return res.json(rows);
  } catch (error) {
    console.error("getAssetCategories DB error:", error);
  }

  try {
    const categories = await readJsonFile(ASSET_CATEGORIES_FILE, defaultCategories);
    return res.json(categories.filter((c) => c.active));
  } catch (fallbackError) {
    console.error("getAssetCategories fallback error:", fallbackError);
    return res.status(500).json({ message: "Failed to fetch asset categories." });
  }
};

exports.createAssetCategory = async (req, res) => {
  const { name, description, depreciation_rate, useful_life_years } = req.body;

  if (!name) {
    return res.status(400).json({ message: "Asset category name is required." });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO asset_categories (name, description, depreciation_rate, useful_life_years)
       VALUES (?, ?, ?, ?)`,
      [name, description || null, depreciation_rate || 0, useful_life_years || null]
    );
    return res.status(201).json({
      message: "Asset category created successfully.",
      categoryId: result.insertId,
    });
  } catch (error) {
    console.error("createAssetCategory DB error:", error);
  }

  try {
    const categories = await readJsonFile(ASSET_CATEGORIES_FILE, defaultCategories);
    const newCategory = {
      id: categories.length > 0 ? Math.max(...categories.map((c) => c.id)) + 1 : 1,
      name,
      description: description || null,
      depreciation_rate: depreciation_rate || 0,
      useful_life_years: useful_life_years || null,
      active: true,
    };
    categories.push(newCategory);
    await writeJsonFile(ASSET_CATEGORIES_FILE, categories);
    return res.status(201).json({
      message: "Asset category created successfully.",
      categoryId: newCategory.id,
    });
  } catch (fallbackError) {
    console.error("createAssetCategory fallback error:", fallbackError);
    return res.status(500).json({ message: "Failed to create asset category." });
  }
};

// Asset Controllers

exports.getAssets = async (req, res) => {
  const { status, category_id, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    let query = `SELECT a.id, a.asset_id, a.name, a.description, a.serial_number,
                        a.purchase_date, a.purchase_price, a.status, a.condition,
                        a.location, ac.id AS category_id, ac.name AS category_name,
                        a.created_at, a.updated_at
                 FROM assets a
                 LEFT JOIN asset_categories ac ON a.asset_category_id = ac.id
                 WHERE 1=1`;

    const params = [];

    if (status) {
      query += ` AND a.status = ?`;
      params.push(status);
    }
    if (category_id) {
      query += ` AND a.asset_category_id = ?`;
      params.push(category_id);
    }

    query += ` ORDER BY a.created_at DESC LIMIT ? OFFSET ?`;
    params.push(Number(limit), offset);

    const [rows] = await pool.query(query, params);

    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM assets WHERE 1=1${status ? " AND status = ?" : ""}${category_id ? " AND asset_category_id = ?" : ""}`,
      status && category_id ? [status, category_id] : status ? [status] : category_id ? [category_id] : []
    );

    return res.json({
      data: rows,
      total: countResult[0].total,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    console.error("getAssets DB error:", error);
  }

  try {
    const assets = await readJsonFile(ASSETS_FILE, defaultAssets);
    const categories = await readJsonFile(ASSET_CATEGORIES_FILE, defaultCategories);

    let filtered = assets;
    if (status) filtered = filtered.filter((a) => a.status === status);
    if (category_id) filtered = filtered.filter((a) => a.asset_category_id === Number(category_id));

    const paginated = filtered.slice(offset, offset + Number(limit));
    const enriched = paginated.map((a) => ({
      ...a,
      category_name: categories.find((c) => c.id === a.asset_category_id)?.name || "",
    }));

    return res.json({
      data: enriched,
      total: filtered.length,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (fallbackError) {
    console.error("getAssets fallback error:", fallbackError);
    return res.status(500).json({ message: "Failed to fetch assets." });
  }
};

exports.getAssetById = async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await pool.query(
      `SELECT a.id, a.asset_id, a.name, a.description, a.serial_number,
              a.purchase_date, a.purchase_price, a.status, a.condition,
              a.location, a.supplier, a.warranty_expiry, a.notes,
              ac.id AS category_id, ac.name AS category_name,
              a.created_at, a.updated_at
       FROM assets a
       LEFT JOIN asset_categories ac ON a.asset_category_id = ac.id
       WHERE a.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Asset not found." });
    }

    return res.json(rows[0]);
  } catch (error) {
    console.error("getAssetById DB error:", error);
  }

  try {
    const assets = await readJsonFile(ASSETS_FILE, defaultAssets);
    const categories = await readJsonFile(ASSET_CATEGORIES_FILE, defaultCategories);
    const asset = assets.find((a) => a.id === Number(id));

    if (!asset) {
      return res.status(404).json({ message: "Asset not found." });
    }

    return res.json({
      ...asset,
      category_name: categories.find((c) => c.id === asset.asset_category_id)?.name || "",
    });
  } catch (fallbackError) {
    console.error("getAssetById fallback error:", fallbackError);
    return res.status(500).json({ message: "Failed to fetch asset." });
  }
};

exports.createAsset = async (req, res) => {
  const {
    asset_id,
    name,
    asset_category_id,
    serial_number,
    purchase_date,
    purchase_price,
    supplier,
    warranty_expiry,
    description,
    location,
    notes,
  } = req.body;

  if (!asset_id || !name || !asset_category_id) {
    return res.status(400).json({ message: "Asset ID, name, and category are required." });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO assets 
       (asset_id, name, asset_category_id, serial_number, purchase_date, purchase_price,
        supplier, warranty_expiry, description, location, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', ?)`,
      [
        asset_id,
        name,
        asset_category_id,
        serial_number || null,
        purchase_date || null,
        purchase_price || null,
        supplier || null,
        warranty_expiry || null,
        description || null,
        location || null,
        notes || null,
      ]
    );

    // Log audit
    await logAuditAction("asset_created", null, { asset_id, name, asset_category_id, serial_number }, req.user?.id || 1, `Asset '${name}' (${asset_id}) was created`);

    return res.status(201).json({
      message: "Asset created successfully.",
      assetId: result.insertId,
    });
  } catch (error) {
    console.error("createAsset DB error:", error);
  }

  try {
    const assets = await readJsonFile(ASSETS_FILE, defaultAssets);
    const newAsset = {
      id: assets.length > 0 ? Math.max(...assets.map((a) => a.id)) + 1 : 1,
      asset_id,
      name,
      asset_category_id: Number(asset_category_id),
      serial_number: serial_number || null,
      purchase_date: purchase_date || null,
      purchase_price: purchase_price || null,
      supplier: supplier || null,
      warranty_expiry: warranty_expiry || null,
      description: description || null,
      location: location || null,
      status: "available",
      condition: "good",
      notes: notes || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    assets.push(newAsset);
    await writeJsonFile(ASSETS_FILE, assets);

    // Log audit fallback
    await logAuditAction("asset_created", null, newAsset, req.user?.id || 1, `Asset '${name}' (${asset_id}) was created (Fallback)`);

    return res.status(201).json({
      message: "Asset created successfully.",
      assetId: newAsset.id,
    });
  } catch (fallbackError) {
    console.error("createAsset fallback error:", fallbackError);
    return res.status(500).json({ message: "Failed to create asset." });
  }
};

exports.updateAsset = async (req, res) => {
  const { id } = req.params;
  const { name, asset_category_id, serial_number, purchase_date, purchase_price, supplier, warranty_expiry, description, location, condition, notes } =
    req.body;

  try {
    const [result] = await pool.query(
      `UPDATE assets SET name = ?, asset_category_id = ?, serial_number = ?, purchase_date = ?,
              purchase_price = ?, supplier = ?, warranty_expiry = ?, description = ?,
              location = ?, condition = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        name || null,
        asset_category_id || null,
        serial_number || null,
        purchase_date || null,
        purchase_price || null,
        supplier || null,
        warranty_expiry || null,
        description || null,
        location || null,
        condition || null,
        notes || null,
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Asset not found." });
    }

    // Log audit
    await logAuditAction("asset_updated", null, req.body, req.user?.id || 1, `Asset ID ${id} was updated`);

    return res.json({ message: "Asset updated successfully." });
  } catch (error) {
    console.error("updateAsset DB error:", error);
  }

  try {
    const assets = await readJsonFile(ASSETS_FILE, defaultAssets);
    const index = assets.findIndex((a) => a.id === Number(id));

    if (index === -1) {
      return res.status(404).json({ message: "Asset not found." });
    }

    assets[index] = {
      ...assets[index],
      name: name || assets[index].name,
      asset_category_id: asset_category_id || assets[index].asset_category_id,
      serial_number: serial_number !== undefined ? serial_number : assets[index].serial_number,
      purchase_date: purchase_date !== undefined ? purchase_date : assets[index].purchase_date,
      purchase_price: purchase_price !== undefined ? purchase_price : assets[index].purchase_price,
      supplier: supplier !== undefined ? supplier : assets[index].supplier,
      warranty_expiry: warranty_expiry !== undefined ? warranty_expiry : assets[index].warranty_expiry,
      description: description !== undefined ? description : assets[index].description,
      location: location !== undefined ? location : assets[index].location,
      condition: condition !== undefined ? condition : assets[index].condition,
      notes: notes !== undefined ? notes : assets[index].notes,
      updated_at: new Date().toISOString(),
    };

    await writeJsonFile(ASSETS_FILE, assets);
    // Log audit fallback
    await logAuditAction("asset_updated", null, assets[index], req.user?.id || 1, `Asset ID ${id} was updated (Fallback)`);

    return res.json({ message: "Asset updated successfully." });
  } catch (fallbackError) {
    console.error("updateAsset fallback error:", fallbackError);
    return res.status(500).json({ message: "Failed to update asset." });
  }
};

exports.deleteAsset = async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await pool.query(`DELETE FROM assets WHERE id = ?`, [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Asset not found." });
    }

    // Log audit
    await logAuditAction("asset_deleted", null, null, req.user?.id || 1, `Asset ID ${id} was deleted`);

    return res.json({ message: "Asset deleted successfully." });
  } catch (error) {
    console.error("deleteAsset DB error:", error);
  }

  try {
    const assets = await readJsonFile(ASSETS_FILE, defaultAssets);
    const filtered = assets.filter((a) => a.id !== Number(id));

    if (filtered.length === assets.length) {
      return res.status(404).json({ message: "Asset not found." });
    }

    await writeJsonFile(ASSETS_FILE, filtered);
    // Log audit fallback
    await logAuditAction("asset_deleted", null, null, req.user?.id || 1, `Asset ID ${id} was deleted (Fallback)`);

    return res.json({ message: "Asset deleted successfully." });
  } catch (fallbackError) {
    console.error("deleteAsset fallback error:", fallbackError);
    return res.status(500).json({ message: "Failed to delete asset." });
  }
};

// Asset Assignment Controllers

exports.assignAssetToEmployee = async (req, res) => {
  const reviewer_id = req.user?.id;
  const { asset_id, employee_id, expected_return_date, notes } = req.body;

  if (!asset_id || !employee_id) {
    return res.status(400).json({ message: "Asset ID and employee ID are required." });
  }

  if (!reviewer_id) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    await pool.query(`START TRANSACTION`);

    const [assetRows] = await pool.query(`SELECT status FROM assets WHERE id = ? FOR UPDATE`, [asset_id]);

    if (assetRows.length === 0) {
      await pool.query(`ROLLBACK`);
      return res.status(404).json({ message: "Asset not found." });
    }

    if (assetRows[0].status !== "available") {
      await pool.query(`ROLLBACK`);
      return res.status(400).json({ message: "Asset is not available for assignment." });
    }

    const [assignResult] = await pool.query(
      `INSERT INTO asset_assignments (asset_id, employee_id, expected_return_date, notes, assigned_by)
       VALUES (?, ?, ?, ?, ?)`,
      [asset_id, employee_id, expected_return_date || null, notes || null, reviewer_id]
    );

    await pool.query(`UPDATE assets SET status = 'assigned', updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [asset_id]);

    await pool.query(`COMMIT`);

    // Log audit and notify employee
    await logAuditAction("asset_assigned", null, { asset_id, employee_id }, reviewer_id, `Asset ID ${asset_id} assigned to Employee ID ${employee_id}`);
    await createNotification(
      employee_id,
      "Asset Allocated",
      `A new asset (${assetRows[0].name || "Item"}) has been allocated to you. Expected return: ${expected_return_date || "Not specified"}.`,
      "asset"
    );

    return res.status(201).json({
      message: "Asset assigned to employee successfully.",
      assignmentId: assignResult.insertId,
    });
  } catch (error) {
    await pool.query(`ROLLBACK`);
    console.error("assignAssetToEmployee DB error:", error);
  }

  try {
    const assets = await readJsonFile(ASSETS_FILE, defaultAssets);
    const assignments = await readJsonFile(ASSET_ASSIGNMENTS_FILE, defaultAssignments);

    const assetIndex = assets.findIndex((a) => a.id === Number(asset_id));
    if (assetIndex === -1) {
      return res.status(404).json({ message: "Asset not found." });
    }

    if (assets[assetIndex].status !== "available") {
      return res.status(400).json({ message: "Asset is not available for assignment." });
    }

    const newAssignment = {
      id: assignments.length > 0 ? Math.max(...assignments.map((a) => a.id)) + 1 : 1,
      asset_id: Number(asset_id),
      employee_id: Number(employee_id),
      assigned_date: new Date().toISOString(),
      expected_return_date: expected_return_date || null,
      actual_return_date: null,
      return_condition: null,
      notes: notes || null,
      status: "active",
      assigned_by: reviewer_id,
      returned_by: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    assignments.push(newAssignment);
    assets[assetIndex].status = "assigned";
    assets[assetIndex].updated_at = new Date().toISOString();

    await writeJsonFile(ASSETS_FILE, assets);
    await writeJsonFile(ASSET_ASSIGNMENTS_FILE, assignments);

    // Log audit and notify employee fallback
    await logAuditAction("asset_assigned", null, newAssignment, reviewer_id, `Asset ID ${asset_id} assigned to Employee ID ${employee_id} (Fallback)`);
    await createNotification(
      employee_id,
      "Asset Allocated",
      `A new asset (${assets[assetIndex].name || "Item"}) has been allocated to you. Expected return: ${expected_return_date || "Not specified"}.`,
      "asset"
    );

    return res.status(201).json({
      message: "Asset assigned to employee successfully.",
      assignmentId: newAssignment.id,
    });
  } catch (fallbackError) {
    console.error("assignAssetToEmployee fallback error:", fallbackError);
    return res.status(500).json({ message: "Failed to assign asset." });
  }
};

exports.returnAsset = async (req, res) => {
  const reviewer_id = req.user?.id;
  const { assignment_id, return_condition, notes } = req.body;

  if (!assignment_id) {
    return res.status(400).json({ message: "Assignment ID is required." });
  }

  if (!reviewer_id) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    await pool.query(`START TRANSACTION`);

    const [assignRows] = await pool.query(
      `SELECT asset_id, employee_id FROM asset_assignments WHERE id = ? AND status = 'active' FOR UPDATE`,
      [assignment_id]
    );

    if (assignRows.length === 0) {
      await pool.query(`ROLLBACK`);
      return res.status(404).json({ message: "Active assignment not found." });
    }

    const { asset_id, employee_id } = assignRows[0];

    const newStatus = return_condition === "damaged" ? "damaged" : "available";

    await pool.query(
      `UPDATE asset_assignments SET status = 'returned', actual_return_date = CURRENT_TIMESTAMP, 
              return_condition = ?, notes = ?, returned_by = ? WHERE id = ?`,
      [return_condition || null, notes || null, reviewer_id, assignment_id]
    );

    await pool.query(`UPDATE assets SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [newStatus, asset_id]);

    await pool.query(`COMMIT`);

    // Log audit and notify employee
    await logAuditAction("asset_returned", { assignment_id }, { return_condition, notes }, reviewer_id, `Asset ID ${asset_id} was returned by Employee ID ${employee_id}`);
    await createNotification(
      employee_id,
      "Asset Returned",
      `Your return process for the assigned asset has been completed. Condition: ${return_condition}.`,
      "asset"
    );

    return res.json({ message: "Asset returned successfully." });
  } catch (error) {
    await pool.query(`ROLLBACK`);
    console.error("returnAsset DB error:", error);
  }

  try {
    const assignments = await readJsonFile(ASSET_ASSIGNMENTS_FILE, defaultAssignments);
    const assets = await readJsonFile(ASSETS_FILE, defaultAssets);

    const assignmentIndex = assignments.findIndex((a) => a.id === Number(assignment_id) && a.status === "active");

    if (assignmentIndex === -1) {
      return res.status(404).json({ message: "Active assignment not found." });
    }

    const { asset_id, employee_id } = assignments[assignmentIndex];
    const newStatus = return_condition === "damaged" ? "damaged" : "available";

    assignments[assignmentIndex] = {
      ...assignments[assignmentIndex],
      status: "returned",
      actual_return_date: new Date().toISOString(),
      return_condition: return_condition || null,
      notes: notes || null,
      returned_by: reviewer_id,
      updated_at: new Date().toISOString(),
    };

    const assetIndex = assets.findIndex((a) => a.id === Number(asset_id));
    if (assetIndex !== -1) {
      assets[assetIndex].status = newStatus;
      assets[assetIndex].updated_at = new Date().toISOString();
    }

    await writeJsonFile(ASSET_ASSIGNMENTS_FILE, assignments);
    await writeJsonFile(ASSETS_FILE, assets);

    // Log audit and notify employee fallback
    await logAuditAction("asset_returned", { assignment_id }, { return_condition, notes }, reviewer_id, `Asset ID ${asset_id} was returned by Employee ID ${employee_id} (Fallback)`);
    await createNotification(
      employee_id,
      "Asset Returned",
      `Your return process for the assigned asset has been completed. Condition: ${return_condition}.`,
      "asset"
    );

    return res.json({ message: "Asset returned successfully." });
  } catch (fallbackError) {
    console.error("returnAsset fallback error:", fallbackError);
    return res.status(500).json({ message: "Failed to return asset." });
  }
};

exports.getCurrentAssignments = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT aa.id, a.id AS asset_id, a.asset_id AS asset_code, a.name AS asset_name,
              ac.name AS category_name, a.serial_number, aa.employee_id, 
              e.name AS employee_name, e.email, aa.assigned_date, aa.expected_return_date,
              aa.status
       FROM asset_assignments aa
       JOIN assets a ON aa.asset_id = a.id
       LEFT JOIN asset_categories ac ON a.asset_category_id = ac.id
       LEFT JOIN employees e ON aa.employee_id = e.id
       WHERE aa.status = 'active'
       ORDER BY aa.assigned_date DESC`
    );

    return res.json(rows);
  } catch (error) {
    console.error("getCurrentAssignments DB error:", error);
  }

  try {
    const assignments = await readJsonFile(ASSET_ASSIGNMENTS_FILE, defaultAssignments);
    const assets = await readJsonFile(ASSETS_FILE, defaultAssets);
    const categories = await readJsonFile(ASSET_CATEGORIES_FILE, defaultCategories);

    const active = assignments
      .filter((aa) => aa.status === "active")
      .map((aa) => {
        const asset = assets.find((a) => a.id === aa.asset_id) || {};
        const category = categories.find((c) => c.id === asset.asset_category_id) || {};
        return {
          id: aa.id,
          asset_id: asset.id,
          asset_code: asset.asset_id,
          asset_name: asset.name,
          category_name: category.name,
          serial_number: asset.serial_number,
          employee_id: aa.employee_id,
          assigned_date: aa.assigned_date,
          expected_return_date: aa.expected_return_date,
          status: aa.status,
        };
      })
      .sort((a, b) => new Date(b.assigned_date) - new Date(a.assigned_date));

    return res.json(active);
  } catch (fallbackError) {
    console.error("getCurrentAssignments fallback error:", fallbackError);
    return res.status(500).json({ message: "Failed to fetch current assignments." });
  }
};

exports.getEmployeeAssets = async (req, res) => {
  const { employee_id } = req.params;

  try {
    const [rows] = await pool.query(
      `SELECT aa.id, a.id AS asset_id, a.asset_id AS asset_code, a.name AS asset_name,
              ac.name AS category_name, a.serial_number, a.status,
              aa.assigned_date, aa.expected_return_date, aa.actual_return_date,
              aa.status AS assignment_status
       FROM asset_assignments aa
       JOIN assets a ON aa.asset_id = a.id
       LEFT JOIN asset_categories ac ON a.asset_category_id = ac.id
       WHERE aa.employee_id = ?
       ORDER BY aa.assigned_date DESC`,
      [employee_id]
    );

    return res.json(rows);
  } catch (error) {
    console.error("getEmployeeAssets DB error:", error);
  }

  try {
    const assignments = await readJsonFile(ASSET_ASSIGNMENTS_FILE, defaultAssignments);
    const assets = await readJsonFile(ASSETS_FILE, defaultAssets);
    const categories = await readJsonFile(ASSET_CATEGORIES_FILE, defaultCategories);

    const employeeAssets = assignments
      .filter((aa) => aa.employee_id === Number(employee_id))
      .map((aa) => {
        const asset = assets.find((a) => a.id === aa.asset_id) || {};
        const category = categories.find((c) => c.id === asset.asset_category_id) || {};
        return {
          id: aa.id,
          asset_id: asset.id,
          asset_code: asset.asset_id,
          asset_name: asset.name,
          category_name: category.name,
          serial_number: asset.serial_number,
          status: asset.status,
          assigned_date: aa.assigned_date,
          expected_return_date: aa.expected_return_date,
          actual_return_date: aa.actual_return_date,
          assignment_status: aa.status,
        };
      })
      .sort((a, b) => new Date(b.assigned_date) - new Date(a.assigned_date));

    return res.json(employeeAssets);
  } catch (fallbackError) {
    console.error("getEmployeeAssets fallback error:", fallbackError);
    return res.status(500).json({ message: "Failed to fetch employee assets." });
  }
};

exports.getAssetStatusSummary = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT status, COUNT(*) as count FROM assets GROUP BY status`
    );

    return res.json(rows);
  } catch (error) {
    console.error("getAssetStatusSummary DB error:", error);
  }

  try {
    const assets = await readJsonFile(ASSETS_FILE, defaultAssets);
    const summary = {};

    assets.forEach((asset) => {
      summary[asset.status] = (summary[asset.status] || 0) + 1;
    });

    const result = Object.entries(summary).map(([status, count]) => ({ status, count }));
    return res.json(result);
  } catch (fallbackError) {
    console.error("getAssetStatusSummary fallback error:", fallbackError);
    return res.status(500).json({ message: "Failed to fetch asset status summary." });
  }
};
