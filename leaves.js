const express = require("express");
const { authenticate, authorizeRoles } = require("../middleware/auth");
const {
  applyLeave,
  getLeaveRequestsForApproval,
  getLeaveTypes,
  getLeaveBalance,
  updateLeaveStatus,
} = require("../controllers/leaveController");

const router = express.Router();

router.get("/types", authenticate, getLeaveTypes);
router.get("/balance", authenticate, getLeaveBalance);
router.post("/apply", authenticate, applyLeave);
router.patch(
  "/:id/status",
  authenticate,
  authorizeRoles("manager", "hr", "admin"),
  updateLeaveStatus
);
router.get(
  "/approval",
  authenticate,
  authorizeRoles("manager", "hr", "admin"),
  getLeaveRequestsForApproval
);

module.exports = router;
