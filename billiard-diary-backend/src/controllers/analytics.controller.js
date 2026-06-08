const asyncHandler = require("../middlewares/asyncHandler");
const service = require("../services/analytics.service");

const getFilters = asyncHandler(async (req, res) => {
  const filters = await service.getFilters(req.query, req.user);
  res.json({ ok: true, filters });
});

const getAttendance = asyncHandler(async (req, res) => {
  const attendance = await service.getAttendance(req.query, req.user);
  res.json({ ok: true, attendance });
});

const getPerformance = asyncHandler(async (req, res) => {
  const performance = await service.getPerformance(req.query, req.user);
  res.json({ ok: true, performance });
});

const getProgress = asyncHandler(async (req, res) => {
  const progress = await service.getProgress(req.query, req.user);
  res.json({ ok: true, progress });
});

module.exports = {
  getFilters,
  getAttendance,
  getPerformance,
  getProgress,
};