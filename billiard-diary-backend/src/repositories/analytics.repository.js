const pool = require("../db");

const groupColumns =
  "id, name, coach_id, description, created_at, updated_at, deleted_at";
const userColumns =
  "users.id, users.email, users.name, users.role, users.coach_id, users.created_at, users.updated_at, users.deleted_at";
const exerciseColumns =
  "id, title, description, position, author_id, folder_id, created_at, updated_at, deleted_at";

const findCoachGroups = async (coachId) => {
  const result = await pool.query(
    `SELECT ${groupColumns}
     FROM groups
     WHERE coach_id = $1
       AND deleted_at IS NULL
     ORDER BY name ASC, id ASC`,
    [coachId],
  );

  return result.rows;
};

const findGroupAthletes = async ({ coachId, groupId }) => {
  const result = await pool.query(
    `SELECT ${userColumns}
     FROM athlete_groups
     JOIN users ON users.id = athlete_groups.athlete_id
       AND users.deleted_at IS NULL
     JOIN groups ON groups.id = athlete_groups.group_id
       AND groups.deleted_at IS NULL
     WHERE athlete_groups.group_id = $1
       AND groups.coach_id = $2
       AND users.coach_id = $2
       AND users.role = 'athlete'
       AND athlete_groups.deleted_at IS NULL
     ORDER BY users.name ASC, users.id ASC`,
    [groupId, coachId],
  );

  return result.rows;
};

const findCoachExercises = async (coachId) => {
  const result = await pool.query(
    `SELECT ${exerciseColumns}
     FROM exercise
     WHERE author_id = $1
       AND deleted_at IS NULL
     ORDER BY title ASC, id ASC`,
    [coachId],
  );

  return result.rows;
};

const findCoachExerciseById = async ({ coachId, exerciseId }) => {
  const result = await pool.query(
    `SELECT ${exerciseColumns}
     FROM exercise
     WHERE id = $1
       AND author_id = $2
       AND deleted_at IS NULL`,
    [exerciseId, coachId],
  );

  return result.rows[0] ?? null;
};

const applyDateFilters = (where, values, tableAlias, { dateFrom, dateTo }) => {
  if (dateFrom) {
    values.push(dateFrom);
    where.push(`${tableAlias}.starts_at >= $${values.length}`);
  }

  if (dateTo) {
    values.push(dateTo);
    where.push(`${tableAlias}.starts_at <= $${values.length}`);
  }
};

const findPerformedExercisesByAthlete = async ({
  coachId,
  groupId,
  athleteId,
  dateFrom,
  dateTo,
}) => {
  const values = [coachId, groupId, athleteId];
  const where = [
    "athlete_training.coach_id = $1",
    "group_training.group_id = $2",
    "athlete_training.athlete_id = $3",
    "athlete_training.deleted_at IS NULL",
    "group_training.deleted_at IS NULL",
    "training_item.deleted_at IS NULL",
    "training_item.status = 'completed'",
    "COALESCE(training_item.result_attempts, 0) > 0",
    "exercise.deleted_at IS NULL",
    "exercise.author_id = $1",
  ];

  applyDateFilters(where, values, "athlete_training", { dateFrom, dateTo });

  const result = await pool.query(
    `SELECT DISTINCT exercise.${exerciseColumns.replace(/, /g, ", exercise.")}
     FROM training_item
     JOIN athlete_training ON athlete_training.id = training_item.athlete_training_id
     JOIN group_training ON group_training.id = athlete_training.group_training_id
     JOIN exercise ON exercise.id = training_item.exercise_id
     WHERE ${where.join(" AND ")}
     ORDER BY exercise.title ASC, exercise.id ASC`,
    values,
  );

  return result.rows;
};

const findAttendanceRows = async ({ coachId, groupId, athleteId, dateFrom, dateTo }) => {
  const values = [coachId];
  const where = [
    "athlete_training.coach_id = $1",
    "athlete_training.deleted_at IS NULL",
    "users.deleted_at IS NULL",
    "athlete_training.attendance_status IN ('present', 'absent')",
  ];

  if (groupId) {
    values.push(groupId);
    where.push(`group_training.group_id = $${values.length}`);
    where.push("group_training.deleted_at IS NULL");
  }

  if (athleteId) {
    values.push(athleteId);
    where.push(`athlete_training.athlete_id = $${values.length}`);
  }

  applyDateFilters(where, values, "athlete_training", { dateFrom, dateTo });

  const result = await pool.query(
    `SELECT athlete_training.id AS athlete_training_id,
            athlete_training.group_training_id,
            athlete_training.athlete_id,
            users.name AS athlete_name,
            group_training.group_id,
            groups.name AS group_name,
            athlete_training.starts_at,
            athlete_training.attendance_status
     FROM athlete_training
     JOIN users ON users.id = athlete_training.athlete_id
     LEFT JOIN group_training ON group_training.id = athlete_training.group_training_id
     LEFT JOIN groups ON groups.id = group_training.group_id
     WHERE ${where.join(" AND ")}
     ORDER BY athlete_training.starts_at ASC, athlete_training.id ASC`,
    values,
  );

  return result.rows;
};


const findPerformanceRows = async ({
  coachId,
  groupId,
  athleteId,
  exerciseId,
  dateFrom,
  dateTo,
}) => {
  const values = [coachId];
  const where = [
    "athlete_training.coach_id = $1",
    "athlete_training.deleted_at IS NULL",
    "training_item.deleted_at IS NULL",
    "users.deleted_at IS NULL",
    "exercise.deleted_at IS NULL",
    "exercise.author_id = $1",
  ];

  if (groupId) {
    values.push(groupId);
    where.push(`group_training.group_id = $${values.length}`);
    where.push("group_training.deleted_at IS NULL");
  }

  if (athleteId) {
    values.push(athleteId);
    where.push(`athlete_training.athlete_id = $${values.length}`);
  }

  if (exerciseId) {
    values.push(exerciseId);
    where.push(`training_item.exercise_id = $${values.length}`);
  }

  applyDateFilters(where, values, "athlete_training", { dateFrom, dateTo });

  const result = await pool.query(
    `SELECT athlete_training.id AS athlete_training_id,
            athlete_training.group_training_id,
            athlete_training.athlete_id,
            users.name AS athlete_name,
            group_training.group_id,
            groups.name AS group_name,
            athlete_training.starts_at,
            athlete_training.attendance_status,
            training_item.id AS training_item_id,
            training_item.exercise_id,
            exercise.title AS exercise_title,
            training_item.target_attempts,
            training_item.result_attempts,
            training_item.result_successes,
            training_item.status AS training_item_status
     FROM training_item
     JOIN athlete_training ON athlete_training.id = training_item.athlete_training_id
     JOIN users ON users.id = athlete_training.athlete_id
     LEFT JOIN group_training ON group_training.id = athlete_training.group_training_id
     LEFT JOIN groups ON groups.id = group_training.group_id
     JOIN exercise ON exercise.id = training_item.exercise_id
     WHERE ${where.join(" AND ")}
     ORDER BY athlete_training.starts_at ASC, athlete_training.id ASC, training_item.order_index ASC, training_item.id ASC`,
    values,
  );

  return result.rows;
};

const findProgressRows = async (filters) => findPerformanceRows(filters);

module.exports = {
  findCoachGroups,
  findGroupAthletes,
  findCoachExercises,
  findCoachExerciseById,
  findPerformedExercisesByAthlete,
  findAttendanceRows,
  findPerformanceRows,
  findProgressRows,
};
