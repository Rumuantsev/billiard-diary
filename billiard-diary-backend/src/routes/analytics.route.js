const express = require("express");
const router = express.Router();

const { authenticate } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const {
  analyticsAttendanceQuerySchema,
  analyticsFiltersQuerySchema,
  analyticsPerformanceQuerySchema,
  analyticsProgressQuerySchema,
} = require("../schemas/analytics.schema");
const controller = require("../controllers/analytics.controller");

router.use(authenticate);

router.get(
  "/filters",
  validate(analyticsFiltersQuerySchema, "query"),
  controller.getFilters,
);
router.get(
  "/attendance",
  validate(analyticsAttendanceQuerySchema, "query"),
  controller.getAttendance,
);
router.get(
  "/performance",
  validate(analyticsPerformanceQuerySchema, "query"),
  controller.getPerformance,
);
router.get(
  "/progress",
  validate(analyticsProgressQuerySchema, "query"),
  controller.getProgress,
);

module.exports = router;