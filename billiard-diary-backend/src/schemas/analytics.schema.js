const analyticsFiltersQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    dateFrom: { type: "string", minLength: 10, maxLength: 35 },
    dateTo: { type: "string", minLength: 10, maxLength: 35 },
    groupId: { type: "integer", minimum: 1 },
    athleteId: { type: "integer", minimum: 1 },
    exerciseId: { type: "integer", minimum: 1 },
  },
};

const analyticsAttendanceQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    dateFrom: { type: "string", minLength: 10, maxLength: 35 },
    dateTo: { type: "string", minLength: 10, maxLength: 35 },
    groupId: { type: "integer", minimum: 1 },
    athleteId: { type: "integer", minimum: 1 },
  },
};

const analyticsPerformanceQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    dateFrom: { type: "string", minLength: 10, maxLength: 35 },
    dateTo: { type: "string", minLength: 10, maxLength: 35 },
    groupId: { type: "integer", minimum: 1 },
    athleteId: { type: "integer", minimum: 1 },
    exerciseId: { type: "integer", minimum: 1 },
  },
};

const analyticsProgressQuerySchema = analyticsPerformanceQuerySchema;

module.exports = {
  analyticsFiltersQuerySchema,
  analyticsAttendanceQuerySchema,
  analyticsPerformanceQuerySchema,
  analyticsProgressQuerySchema,
};