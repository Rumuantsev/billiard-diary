const express = require("express");
const router = express.Router();

const { authenticate } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const {
  addTrainingItemSchema,
  commentParamSchema,
  createTrainingSchema,
  idParamSchema,
  itemParamSchema,
  trainingCommentSchema,
  trainingQuerySchema,
  updateAthleteTrainingSchema,
  updateAttendanceStatusSchema,
  updateGroupTrainingSchema,
  updateTrainingItemResultSchema,
  updateTrainingItemSchema,
  updateTrainingItemStatusSchema,
  updateTrainingStatusSchema,
} = require("../schemas/training.schema");
const controller = require("../controllers/training.controller");

router.use(authenticate);

router.post("/", validate(createTrainingSchema), controller.createTraining);
router.get("/", validate(trainingQuerySchema, "query"), controller.getTrainings);
router.get(
  "/group/:id",
  validate(idParamSchema, "params"),
  controller.getGroupTrainingById,
);
router.patch(
  "/group/:id",
  validate(idParamSchema, "params"),
  validate(updateGroupTrainingSchema),
  controller.updateGroupTraining,
);
router.delete(
  "/group/:id",
  validate(idParamSchema, "params"),
  controller.deleteGroupTraining,
);
router.patch(
  "/group/:id/status",
  validate(idParamSchema, "params"),
  validate(updateTrainingStatusSchema),
  controller.updateGroupTrainingStatus,
);
router.get(
  "/athlete/:id",
  validate(idParamSchema, "params"),
  controller.getAthleteTrainingById,
);
router.patch(
  "/athlete/:id",
  validate(idParamSchema, "params"),
  validate(updateAthleteTrainingSchema),
  controller.updateAthleteTraining,
);
router.delete(
  "/athlete/:id",
  validate(idParamSchema, "params"),
  controller.deleteAthleteTraining,
);
router.patch(
  "/athlete/:id/status",
  validate(idParamSchema, "params"),
  validate(updateTrainingStatusSchema),
  controller.updateAthleteTrainingStatus,
);
router.patch(
  "/athlete/:id/attendance",
  validate(idParamSchema, "params"),
  validate(updateAttendanceStatusSchema),
  controller.updateAthleteTrainingAttendanceStatus,
);
router.get(
  "/athlete/:id/comments",
  validate(idParamSchema, "params"),
  controller.getAthleteTrainingComments,
);
router.post(
  "/athlete/:id/comments",
  validate(idParamSchema, "params"),
  validate(trainingCommentSchema),
  controller.createAthleteTrainingComment,
);
router.patch(
  "/athlete/:id/comments/:commentId",
  validate(commentParamSchema, "params"),
  validate(trainingCommentSchema),
  controller.updateAthleteTrainingComment,
);
router.delete(
  "/athlete/:id/comments/:commentId",
  validate(commentParamSchema, "params"),
  controller.deleteAthleteTrainingComment,
);
router.post(
  "/athlete/:id/items",
  validate(idParamSchema, "params"),
  validate(addTrainingItemSchema),
  controller.addTrainingItem,
);
router.patch(
  "/athlete/:id/items/:itemId",
  validate(itemParamSchema, "params"),
  validate(updateTrainingItemSchema),
  controller.updateTrainingItem,
);
router.delete(
  "/athlete/:id/items/:itemId",
  validate(itemParamSchema, "params"),
  controller.deleteTrainingItem,
);
router.patch(
  "/athlete/:id/items/:itemId/status",
  validate(itemParamSchema, "params"),
  validate(updateTrainingItemStatusSchema),
  controller.updateTrainingItemStatus,
);
router.patch(
  "/athlete/:id/items/:itemId/result",
  validate(itemParamSchema, "params"),
  validate(updateTrainingItemResultSchema),
  controller.updateTrainingItemResult,
);

module.exports = router;