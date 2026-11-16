const { pool } = require('../config/db');

// Meaningful activity types recognized by TeamForge
const ACTION_TYPES = {
  PROJECT_CREATED: 'project_created',
  TEAM_JOINED: 'team_joined',
  TASK_CREATED: 'task_created',
  TASK_STARTED: 'task_started',
  TASK_COMPLETED: 'task_completed',
  APPLICATION_SUBMITTED: 'application_submitted',
};

/**
 * Record a meaningful student activity with deduplication to prevent duplicate records from request retries.
 *
 * @param {Object} params
 * @param {number} params.userId - Authenticated student user ID
 * @param {string} params.actionType - Action type from ACTION_TYPES
 * @param {string} params.entityType - 'project' | 'task' | 'application' | 'team'
 * @param {number} [params.entityId] - ID of affected entity
 * @param {Object} [params.metadata] - Optional safe metadata (no secrets)
 * @param {Object} [params.client] - Optional PostgreSQL transaction client
 */
async function recordActivity({ userId, actionType, entityType, entityId = null, metadata = {}, client = null }) {
  if (!userId || !actionType || !entityType) {
    return null;
  }

  const db = client || pool;

  try {
    // 1. Idempotency guard: prevent duplicate recording within last 3 minutes for identical action & entity
    if (entityId) {
      const existingCheck = await db.query(
        `SELECT id FROM user_activities
         WHERE user_id = $1
           AND action_type = $2
           AND entity_type = $3
           AND entity_id = $4
           AND created_at >= NOW() - INTERVAL '3 minutes'
         LIMIT 1;`,
        [userId, actionType, entityType, entityId]
      );

      if (existingCheck.rows.length > 0) {
        return existingCheck.rows[0];
      }
    }

    // 2. Insert new activity record
    const insertRes = await db.query(
      `INSERT INTO user_activities (user_id, action_type, entity_type, entity_id, metadata)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, user_id, action_type, entity_type, entity_id, created_at;`,
      [userId, actionType, entityType, entityId, JSON.stringify(metadata)]
    );

    return insertRes.rows[0];
  } catch (err) {
    // Non-blocking error handling for activity logging so business actions don't fail if logging has an issue
    console.error('[ActivityService Error] Failed to record activity:', err.message);
    return null;
  }
}

/**
 * Calculate contribution history, heat map data, and activity streaks for a given student.
 * Uses a normalized calendar-date policy (YYYY-MM-DD).
 *
 * @param {number} userId - Target user ID
 * @returns {Promise<Object>} Aggregate statistics and heatmap calendar data
 */
async function getUserStreaks(userId) {
  // Fetch daily contribution counts for the past 365 days
  const dailyRes = await pool.query(
    `SELECT
       TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day_date,
       COUNT(*)::int AS count
     FROM user_activities
     WHERE user_id = $1
       AND created_at >= (NOW() - INTERVAL '365 days')
     GROUP BY day_date
     ORDER BY day_date ASC;`,
    [userId]
  );

  const dailyMap = new Map();
  let totalContributions = 0;

  for (const row of dailyRes.rows) {
    dailyMap.set(row.day_date, row.count);
    totalContributions += row.count;
  }

  // Fetch all historical active calendar dates to compute historical streaks
  const allActiveDatesRes = await pool.query(
    `SELECT DISTINCT
       TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS active_date
     FROM user_activities
     WHERE user_id = $1
     ORDER BY active_date ASC;`,
    [userId]
  );

  const activeDates = allActiveDatesRes.rows.map(r => r.active_date);

  // Compute streaks
  const { currentStreak, longestStreak } = calculateStreaksFromDates(activeDates);

  // Generate clean 365-day calendar series using UTC calendar date math (immune to DST / millisecond shifts)
  const now = new Date();
  const days = [];
  for (let i = 364; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    const dateStr = d.toISOString().split('T')[0];
    const count = dailyMap.get(dateStr) || 0;
    days.push({
      date: dateStr,
      count,
    });
  }

  return {
    totalContributions,
    currentStreak,
    longestStreak,
    dailyCounts: days,
  };
}

/**
 * Pure helper to compute current and longest streak from sorted unique YYYY-MM-DD strings.
 */
function calculateStreaksFromDates(sortedDateStrings) {
  if (!sortedDateStrings || sortedDateStrings.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const dateSet = new Set(sortedDateStrings);

  // Calculate longest streak across history
  let longestStreak = 0;
  let runningStreak = 0;
  let prevDate = null;

  for (const dateStr of sortedDateStrings) {
    const curr = new Date(dateStr + 'T00:00:00Z');
    if (!prevDate) {
      runningStreak = 1;
    } else {
      const diffMs = curr.getTime() - prevDate.getTime();
      const diffDays = Math.round(diffMs / (24 * 60 * 60 * 1000));
      if (diffDays === 1) {
        runningStreak++;
      } else if (diffDays > 1) {
        runningStreak = 1;
      }
    }
    if (runningStreak > longestStreak) {
      longestStreak = runningStreak;
    }
    prevDate = curr;
  }

  // Calculate current streak:
  // Must check if today or yesterday was active.
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  let currentStreak = 0;
  let checkDate = null;

  if (dateSet.has(todayStr)) {
    checkDate = new Date(todayStr + 'T00:00:00Z');
  } else if (dateSet.has(yesterdayStr)) {
    checkDate = new Date(yesterdayStr + 'T00:00:00Z');
  }

  if (checkDate) {
    while (true) {
      const str = checkDate.toISOString().split('T')[0];
      if (dateSet.has(str)) {
        currentStreak++;
        checkDate = new Date(checkDate.getTime() - 24 * 60 * 60 * 1000);
      } else {
        break;
      }
    }
  }

  return {
    currentStreak,
    longestStreak,
  };
}

module.exports = {
  ACTION_TYPES,
  recordActivity,
  getUserStreaks,
  calculateStreaksFromDates,
};
