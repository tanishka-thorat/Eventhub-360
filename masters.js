const express = require("express");
const { authenticate, authorizeRoles } = require("../middleware/auth");
const { getDepartments, getSkills, createDepartment, createSkill } = require("../controllers/masterController");
const router = express.Router();

router.get("/departments", authenticate, getDepartments);
router.get("/skills", authenticate, getSkills);
router.post("/departments", authenticate, authorizeRoles("admin", "hr"), createDepartment);
router.post("/skills", authenticate, authorizeRoles("admin", "hr"), createSkill);

module.exports = router;
