const AppError = require("../utils/appError");
const repository = require("../repositories/analytics.repository");
const { toCamelExercise, toCamelGroup, toCamelUser } = require("../utils/caseMapper");

const ensureCoach = (user) => {
  if (user.role !== "coach") {
    throw new AppError(403, "forbidden", "Analytics is available only for coaches");
  }
};

const parseDateFilter = (value, fieldName) => {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(
      400,
      "invalid_analytics_period",
      `${fieldName} must be a valid date`,
    );
  }

  return parsed;
};

const ensureDateRange = ({ dateFrom, dateTo }) => {
  const parsedDateFrom = parseDateFilter(dateFrom, "dateFrom");
  const parsedDateTo = parseDateFilter(dateTo, "dateTo");

  if (!parsedDateFrom || !parsedDateTo) {
    return;
  }

  if (parsedDateFrom.getTime() > parsedDateTo.getTime()) {
    throw new AppError(
      400,
      "invalid_analytics_period",
      "dateFrom must be earlier than or equal to dateTo",
    );
  }
};

const toNumber = (value) => (value === undefined ? undefined : Number(value));

const getAnalyticsScope = async (query, currentUser) => {
  ensureCoach(currentUser);
  ensureDateRange(query);

  const coachId = currentUser.id;
  const groupId = toNumber(query.groupId);
  const athleteId = toNumber(query.athleteId);

  if (athleteId && !groupId) {
    throw new AppError(
      400,
      "analytics_group_required",
      "groupId is required when athleteId is provided",
    );
  }

  const groups = await repository.findCoachGroups(coachId);
  let athletes = [];

  if (groupId) {
    const group = groups.find((candidate) => Number(candidate.id) === groupId);
    if (!group) {
      throw new AppError(404, "not_found", "Group not found");
    }

    athletes = await repository.findGroupAthletes({ coachId, groupId });
  }

  if (athleteId) {
    const athlete = athletes.find((candidate) => Number(candidate.id) === athleteId);
    if (!athlete) {
      throw new AppError(
        400,
        "invalid_analytics_athlete",
        "Athlete must belong to selected group and current coach",
      );
    }
  }

  return {
    coachId,
    groupId,
    athleteId,
    groups,
    athletes,
    dateFrom: query.dateFrom,
    dateTo: query.dateTo,
  };
};

const rate = (presentCount, missedCount) => {
  const total = presentCount + missedCount;
  return total > 0 ? Math.round((presentCount / total) * 100) : 0;
};

const incrementAttendance = (target, attendanceStatus) => {
  if (attendanceStatus === "present") {
    target.presentCount += 1;
  }

  if (attendanceStatus === "absent") {
    target.missedCount += 1;
  }
};

const dateKey = (value) => new Date(value).toISOString().slice(0, 10);

const buildAttendanceSummary = (rows) => {
  const summary = rows.reduce(
    (acc, row) => {
      incrementAttendance(acc, row.attendance_status);
      return acc;
    },
    { presentCount: 0, missedCount: 0 },
  );

  return {
    ...summary,
    attendanceRate: rate(summary.presentCount, summary.missedCount),
  };
};

const buildByDate = (rows) => {
  const map = new Map();

  rows.forEach((row) => {
    const key = dateKey(row.starts_at);
    if (!map.has(key)) {
      map.set(key, { date: key, presentCount: 0, missedCount: 0 });
    }

    incrementAttendance(map.get(key), row.attendance_status);
  });

  return [...map.values()]
    .map((item) => ({
      ...item,
      attendanceRate: rate(item.presentCount, item.missedCount),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
};

const buildByTraining = (rows) => {
  const map = new Map();

  rows.forEach((row) => {
    const key = row.group_training_id
      ? `group:${row.group_training_id}`
      : `athlete:${row.athlete_training_id}`;

    if (!map.has(key)) {
      map.set(key, {
        groupTrainingId: row.group_training_id,
        athleteTrainingId: row.group_training_id ? null : row.athlete_training_id,
        date: dateKey(row.starts_at),
        groupId: row.group_id,
        groupName: row.group_name,
        presentCount: 0,
        missedCount: 0,
      });
    }

    incrementAttendance(map.get(key), row.attendance_status);
  });

  return [...map.values()]
    .map((item) => ({
      ...item,
      attendanceRate: rate(item.presentCount, item.missedCount),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
};

const buildByAthlete = (rows) => {
  const map = new Map();

  rows.forEach((row) => {
    const key = String(row.athlete_id);
    if (!map.has(key)) {
      map.set(key, {
        athleteId: row.athlete_id,
        athleteName: row.athlete_name,
        groupId: row.group_id,
        groupName: row.group_name,
        presentCount: 0,
        missedCount: 0,
        lastTrainingAt: row.starts_at,
      });
    }

    const item = map.get(key);
    incrementAttendance(item, row.attendance_status);
    if (new Date(row.starts_at).getTime() > new Date(item.lastTrainingAt).getTime()) {
      item.lastTrainingAt = row.starts_at;
    }
  });

  return [...map.values()]
    .map((item) => ({
      ...item,
      attendanceRate: rate(item.presentCount, item.missedCount),
    }))
    .sort((a, b) => a.attendanceRate - b.attendanceRate || b.missedCount - a.missedCount);
};

const getRiskAthletes = (byAthlete) =>
  byAthlete
    .filter((athlete) => athlete.presentCount + athlete.missedCount >= 2)
    .filter((athlete) => athlete.attendanceRate <= 70)
    .slice(0, 5);


const itemAttempts = (row) =>
  row.training_item_status === "completed" ? Number(row.result_attempts ?? 0) : 0;

const itemSuccesses = (row) =>
  row.training_item_status === "completed" ? Number(row.result_successes ?? 0) : 0;

const itemAccuracy = (successes, attempts) =>
  attempts > 0 ? Math.round((successes / attempts) * 100) : 0;

const buildPerformanceKpi = (rows) => {
  const assignedItemsCount = rows.length;
  const completedRows = rows.filter((row) => row.training_item_status === "completed");
  const completedItemsCount = completedRows.length;
  const totalAttempts = completedRows.reduce((sum, row) => sum + itemAttempts(row), 0);
  const totalSuccesses = completedRows.reduce((sum, row) => sum + itemSuccesses(row), 0);

  return {
    accuracy: itemAccuracy(totalSuccesses, totalAttempts),
    assignedItemsCount,
    completedItemsCount,
    totalAttempts,
  };
};

const buildAccuracyByDate = (rows) => {
  const map = new Map();

  rows.forEach((row) => {
    if (row.training_item_status !== "completed") {
      return;
    }

    const key = dateKey(row.starts_at);
    if (!map.has(key)) {
      map.set(key, { date: key, attempts: 0, successes: 0 });
    }

    const item = map.get(key);
    item.attempts += itemAttempts(row);
    item.successes += itemSuccesses(row);
  });

  return [...map.values()]
    .map((item) => ({
      ...item,
      accuracy: itemAccuracy(item.successes, item.attempts),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
};

const buildVolumeByDate = (rows) => {
  const map = new Map();

  rows.forEach((row) => {
    const key = dateKey(row.starts_at);
    if (!map.has(key)) {
      map.set(key, { date: key, assigned: 0, completed: 0 });
    }

    const item = map.get(key);
    item.assigned += 1;
    if (row.training_item_status === "completed") {
      item.completed += 1;
    }
  });

  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
};

const buildPerformanceSummaryTable = (rows) => {
  const map = new Map();

  rows.forEach((row) => {
    const key = String(row.athlete_training_id);
    if (!map.has(key)) {
      map.set(key, {
        athleteTrainingId: row.athlete_training_id,
        groupTrainingId: row.group_training_id,
        date: dateKey(row.starts_at),
        athleteId: row.athlete_id,
        athleteName: row.athlete_name,
        groupId: row.group_id,
        groupName: row.group_name,
        attendanceStatus: row.attendance_status,
        assignedItemsCount: 0,
        completedItemsCount: 0,
        totalAttempts: 0,
        totalSuccesses: 0,
      });
    }

    const item = map.get(key);
    item.assignedItemsCount += 1;

    if (row.training_item_status === "completed") {
      item.completedItemsCount += 1;
      item.totalAttempts += itemAttempts(row);
      item.totalSuccesses += itemSuccesses(row);
    }
  });

  return [...map.values()]
    .map((item) => ({
      ...item,
      accuracy: itemAccuracy(item.totalSuccesses, item.totalAttempts),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
};

const buildPerformanceDetailTable = (rows) =>
  rows
    .map((row) => {
      const attempts = itemAttempts(row);
      const successes = itemSuccesses(row);

      return {
        date: dateKey(row.starts_at),
        athleteTrainingId: row.athlete_training_id,
        groupTrainingId: row.group_training_id,
        athleteId: row.athlete_id,
        athleteName: row.athlete_name,
        groupId: row.group_id,
        groupName: row.group_name,
        exerciseId: row.exercise_id,
        exerciseTitle: row.exercise_title,
        targetAttempts: row.target_attempts,
        resultAttempts: row.result_attempts,
        resultSuccesses: row.result_successes,
        status: row.training_item_status,
        accuracy: itemAccuracy(successes, attempts),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));

const completedProgressRows = (rows) =>
  rows.filter(
    (row) => row.training_item_status === "completed" && itemAttempts(row) > 0,
  );

const averageAccuracy = (rows) => {
  const attempts = rows.reduce((sum, row) => sum + itemAttempts(row), 0);
  const successes = rows.reduce((sum, row) => sum + itemSuccesses(row), 0);
  return itemAccuracy(successes, attempts);
};

const progressTrend = (delta) => {
  if (delta >= 7) {
    return "growth";
  }

  if (delta <= -7) {
    return "decline";
  }

  return "stable";
};

const buildProgressRows = (rows) => {
  const map = new Map();

  completedProgressRows(rows).forEach((row) => {
    const key = `${row.athlete_id}:${row.exercise_id}`;
    if (!map.has(key)) {
      map.set(key, {
        athleteId: row.athlete_id,
        athleteName: row.athlete_name,
        groupId: row.group_id,
        groupName: row.group_name,
        exerciseId: row.exercise_id,
        exerciseTitle: row.exercise_title,
        items: [],
      });
    }

    map.get(key).items.push(row);
  });

  return [...map.values()]
    .map((pair) => {
      const orderedItems = pair.items.sort((a, b) => {
        const byDate = new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime();
        return byDate || Number(a.training_item_id) - Number(b.training_item_id);
      });
      const windowSize = Math.min(3, orderedItems.length);
      const firstAvg = averageAccuracy(orderedItems.slice(0, windowSize));
      const lastAvg = averageAccuracy(orderedItems.slice(-windowSize));
      const delta = lastAvg - firstAvg;
      const attempts = orderedItems.reduce((sum, row) => sum + itemAttempts(row), 0);

      return {
        athleteId: pair.athleteId,
        athleteName: pair.athleteName,
        groupId: pair.groupId,
        groupName: pair.groupName,
        exerciseId: pair.exerciseId,
        exerciseTitle: pair.exerciseTitle,
        executions: orderedItems.length,
        attempts,
        avgAccuracy: averageAccuracy(orderedItems),
        firstAvg,
        lastAvg,
        delta,
        trend: progressTrend(delta),
        points: orderedItems.map((row) => ({
          date: dateKey(row.starts_at),
          accuracy: itemAccuracy(itemSuccesses(row), itemAttempts(row)),
          attempts: itemAttempts(row),
        })),
      };
    })
    .sort(
      (a, b) =>
        Math.abs(b.delta) - Math.abs(a.delta) ||
        b.executions - a.executions ||
        a.athleteName.localeCompare(b.athleteName) ||
        a.exerciseTitle.localeCompare(b.exerciseTitle),
    );
};

const buildProgressChartSeries = (rows) =>
  rows.slice(0, 8).map((row) => ({
    athleteId: row.athleteId,
    athleteName: row.athleteName,
    exerciseId: row.exerciseId,
    exerciseTitle: row.exerciseTitle,
    trend: row.trend,
    points: row.points.map((point) => ({
      date: point.date,
      accuracy: point.accuracy,
    })),
  }));
const getFilters = async (query, currentUser) => {
  const scope = await getAnalyticsScope(query, currentUser);
  const exerciseId = toNumber(query.exerciseId);

  if (exerciseId) {
    const exercise = await repository.findCoachExerciseById({
      coachId: scope.coachId,
      exerciseId,
    });
    if (!exercise) {
      throw new AppError(404, "not_found", "Exercise not found");
    }
  }

  const exercises = scope.athleteId
    ? await repository.findPerformedExercisesByAthlete({
        coachId: scope.coachId,
        groupId: scope.groupId,
        athleteId: scope.athleteId,
        dateFrom: scope.dateFrom,
        dateTo: scope.dateTo,
      })
    : await repository.findCoachExercises(scope.coachId);

  return {
    groups: scope.groups.map((group) => toCamelGroup(group)),
    athletes: scope.athletes.map(toCamelUser),
    exercises: exercises.map(toCamelExercise),
  };
};

const getAttendance = async (query, currentUser) => {
  const scope = await getAnalyticsScope(query, currentUser);
  const rows = await repository.findAttendanceRows(scope);
  const byAthlete = buildByAthlete(rows);

  return {
    kpi: {
      ...buildAttendanceSummary(rows),
      riskAthletes: getRiskAthletes(byAthlete),
    },
    byDate: buildByDate(rows),
    byTraining: buildByTraining(rows),
    byAthlete,
  };
};


const getPerformance = async (query, currentUser) => {
  const scope = await getAnalyticsScope(query, currentUser);
  const exerciseId = toNumber(query.exerciseId);

  if (exerciseId) {
    const exercise = await repository.findCoachExerciseById({
      coachId: scope.coachId,
      exerciseId,
    });
    if (!exercise) {
      throw new AppError(404, "not_found", "Exercise not found");
    }
  }

  const rows = await repository.findPerformanceRows({
    ...scope,
    exerciseId,
  });
  const detailMode = Boolean(scope.athleteId || exerciseId);

  return {
    kpi: buildPerformanceKpi(rows),
    accuracyByDate: buildAccuracyByDate(rows),
    volumeByDate: buildVolumeByDate(rows),
    table: {
      mode: detailMode ? "detail" : "summary",
      rows: detailMode
        ? buildPerformanceDetailTable(rows)
        : buildPerformanceSummaryTable(rows),
    },
  };
};

const getProgress = async (query, currentUser) => {
  const scope = await getAnalyticsScope(query, currentUser);
  const exerciseId = toNumber(query.exerciseId);

  if (exerciseId) {
    const exercise = await repository.findCoachExerciseById({
      coachId: scope.coachId,
      exerciseId,
    });
    if (!exercise) {
      throw new AppError(404, "not_found", "Exercise not found");
    }
  }

  const sourceRows = await repository.findProgressRows({
    ...scope,
    exerciseId,
  });
  const rows = buildProgressRows(sourceRows);

  return {
    pairsCount: rows.length,
    growthCount: rows.filter((row) => row.trend === "growth").length,
    declineCount: rows.filter((row) => row.trend === "decline").length,
    stableCount: rows.filter((row) => row.trend === "stable").length,
    chartSeries: buildProgressChartSeries(rows),
    rows: rows.map(({ points, ...row }) => row),
  };
};
module.exports = {
  getFilters,
  getAttendance,
  getPerformance,
  getProgress,
};
