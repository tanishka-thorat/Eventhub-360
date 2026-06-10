const express = require("express");
const { authenticate } = require("../middleware/auth");
const { getDepartments, getSkills, createDepartment, createSkill } = require("../controllers/masterController");
const router = express.Router();

router.get("/departments", authenticate, getDepartments);
router.get("/skills", authenticate, getSkills);
router.post("/departments", authenticate, createDepartment);
router.post("/skills", authenticate, createSkill);

module.exports = router;
