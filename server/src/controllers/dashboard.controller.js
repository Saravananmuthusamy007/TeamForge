const { pool } = require('../config/db');

// GET /api/dashboard/stats
async function getStudentDashboardStats(req, res, next) {
  try {
    const userId = req.user.id;

    // 1. Projects Count (Owned + Joined)
    const projectsCountRes = await pool.query(
      `SELECT
        COUNT(DISTINCT p.id)::int as total_projects,
        COUNT(DISTINCT CASE WHEN p.owner_id = $1 THEN p.id END)::int as owned_projects,
        COUNT(DISTINCT CASE WHEN pm.user_id = $1 AND p.owner_id != $1 THEN p.id END)::int as joined_projects
       FROM projects p
       LEFT JOIN project_members pm ON pm.project_id = p.id
       WHERE p.owner_id = $1 OR pm.user_id = $1;`,
      [userId]
    );

    // 2. Pending applications & invitations count
    const pendingAppsRes = await pool.query(
      "SELECT COUNT(*)::int as count FROM project_applications WHERE applicant_id = $1 AND status = 'pending';",
      [userId]
    );
    const pendingInvsRes = await pool.query(
      "SELECT COUNT(*)::int as count FROM project_invitations WHERE recipient_id = $1 AND status = 'pending';",
      [userId]
    );

    // 3. User Task Metrics (Tasks assigned to user or in user's projects)
    const taskMetricsRes = await pool.query(
      `SELECT
        COUNT(*)::int as total_assigned,
        COUNT(CASE WHEN t.status = 'To Do' THEN 1 END)::int as todo_count,
        COUNT(CASE WHEN t.status = 'In Progress' THEN 1 END)::int as in_progress_count,
        COUNT(CASE WHEN t.status = 'Completed' THEN 1 END)::int as completed_count,
        COUNT(CASE WHEN t.due_date IS NOT NULL AND t.due_date < CURRENT_DATE AND t.status != 'Completed' THEN 1 END)::int as overdue_count
       FROM project_tasks t
       WHERE t.assigned_to = $1;`,
      [userId]
    );

    const taskMetrics = taskMetricsRes.rows[0];
    const totalAssigned = taskMetrics.total_assigned || 0;
    const completedTasks = taskMetrics.completed_count || 0;
    const completionPercentage = totalAssigned > 0 ? Math.round((completedTasks / totalAssigned) * 100) : 0;

    // Recharts task distribution data
    const taskDistribution = [
      { name: 'To Do', value: taskMetrics.todo_count || 0, color: '#38bdf8' },
      { name: 'In Progress', value: taskMetrics.in_progress_count || 0, color: '#f59e0b' },
      { name: 'Completed', value: taskMetrics.completed_count || 0, color: '#10b981' },
    ];

    // 4. Recently accessed / relevant projects (latest 4)
    const recentProjectsRes = await pool.query(
      `SELECT DISTINCT
        p.id, p.title, p.category, p.status, p.required_team_size, p.created_at,
        u.name as owner_name,
        (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id)::int as current_team_size
       FROM projects p
       INNER JOIN users u ON u.id = p.owner_id
       LEFT JOIN project_members pm ON pm.project_id = p.id
       WHERE p.owner_id = $1 OR pm.user_id = $1
       ORDER BY p.created_at DESC
       LIMIT 4;`,
      [userId]
    );

    // 5. Upcoming deadlines (assigned to user, due soon, not completed)
    const upcomingDeadlinesRes = await pool.query(
      `SELECT
        t.id, t.title, t.priority, t.status, t.due_date,
        p.id as project_id, p.title as project_title,
        CASE
          WHEN t.due_date < CURRENT_DATE THEN true
          ELSE false
        END as is_overdue
       FROM project_tasks t
       INNER JOIN projects p ON p.id = t.project_id
       WHERE t.assigned_to = $1 AND t.status != 'Completed' AND t.due_date IS NOT NULL
       ORDER BY t.due_date ASC
       LIMIT 5;`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      stats: {
        totalProjects: projectsCountRes.rows[0].total_projects || 0,
        ownedProjects: projectsCountRes.rows[0].owned_projects || 0,
        joinedProjects: projectsCountRes.rows[0].joined_projects || 0,
        pendingApplications: pendingAppsRes.rows[0].count || 0,
        pendingInvitations: pendingInvsRes.rows[0].count || 0,
        assignedTasks: totalAssigned,
        completedTasks,
        overdueTasks: taskMetrics.overdue_count || 0,
        completionPercentage,
      },
      taskDistribution,
      recentProjects: recentProjectsRes.rows,
      upcomingDeadlines: upcomingDeadlinesRes.rows,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getStudentDashboardStats,
};
