const express = require("express");
const { authenticate, authorizeRoles } = require("../middleware/auth");
const {
  getAssetCategories,
  createAssetCategory,
  getAssets,
  getAssetById,
  createAsset,
  updateAsset,
  deleteAsset,
  assignAssetToEmployee,
  returnAsset,
  getCurrentAssignments,
  getEmployeeAssets,
  getAssetStatusSummary,
} = require("../controllers/assetController");

const router = express.Router();

// Asset Category Routes
router.get("/categories", authenticate, getAssetCategories);
router.post(
  "/categories",
  authenticate,
  authorizeRoles("admin", "hr"),
  createAssetCategory
);

// Asset Routes
router.get("/", authenticate, getAssets);
router.get("/summary", authenticate, getAssetStatusSummary);
router.get("/:id", authenticate, getAssetById);
router.post("/", authenticate, authorizeRoles("admin", "hr"), createAsset);
router.put("/:id", authenticate, authorizeRoles("admin", "hr"), updateAsset);
router.delete("/:id", authenticate, authorizeRoles("admin", "hr"), deleteAsset);

// Asset Assignment Routes
router.post(
  "/assign",
  authenticate,
  authorizeRoles("admin", "hr", "manager"),
  assignAssetToEmployee
);
router.post(
  "/return",
  authenticate,
  authorizeRoles("admin", "hr", "manager"),
  returnAsset
);
router.get("/assignments/active", authenticate, getCurrentAssignments);
router.get("/assignments/employee/:employee_id", authenticate, getEmployeeAssets);

module.exports = router;
