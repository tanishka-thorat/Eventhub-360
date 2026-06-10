const express = require("express");
const { authenticate, authorizeRoles } = require("../middleware/auth");
const { getAuditLogs } = require("../controllers/auditLogController");

const router = express.Router();

router.get("/", authenticate, authorizeRoles("admin", "hr", "manager"), getAuditLogs);

module.exports = router;
