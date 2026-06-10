const express = require("express");
const { authenticate } = require("../middleware/auth");
const upload = require("../middleware/upload");
const {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
  getStatistics,
  saveEmployeeProfile,
} = require("../controllers/employeeController");

const router = express.Router();

const uploadFields = upload.fields([
  { name: "profile_picture", maxCount: 1 },
  { name: "resume", maxCount: 1 },
  { name: "documents", maxCount: 5 },
]);

const profileUploadFields = upload.fields([
  { name: "profileImage", maxCount: 1 },
  { name: "cvImage", maxCount: 1 },
]);

router.get("/stats", authenticate, getStatistics);
router.post("/profile", authenticate, profileUploadFields, saveEmployeeProfile);
router.get("/", authenticate, getEmployees);
router.get("/:id", authenticate, getEmployeeById);
router.post("/", authenticate, uploadFields, createEmployee);
router.put("/:id", authenticate, uploadFields, updateEmployee);
router.delete("/:id", authenticate, deleteEmployee);

module.exports = router;
