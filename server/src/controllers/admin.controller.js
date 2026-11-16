const { pool } = require('../config/db');

// GET /api/admin/stats
async function getAdminStats(req, res, next) {
  try {
    const usersCount = await pool.query("SELECT COUNT(*)::int as count FROM users WHERE role = 'student';");
    const adminCount = await pool.query("SELECT COUNT(*)::int as count FROM users WHERE role = 'admin';");
    const projectsCount = await pool.query('SELECT COUNT(*)::int as count FROM projects;');
    const openProjectsCount = await pool.query("SELECT COUNT(*)::int as count FROM projects WHERE status = 'open';");
    const appsCount = await pool.query('SELECT COUNT(*)::int as count FROM project_applications;');
    const acceptedAppsCount = await pool.query("SELECT COUNT(*)::int as count FROM project_applications WHERE status = 'accepted';");
    const tasksCount = await pool.query('SELECT COUNT(*)::int as count FROM project_tasks;');
    const completedTasksCount = await pool.query("SELECT COUNT(*)::int as count FROM project_tasks WHERE status = 'Completed';");

    // Projects by category breakdown
    const categoryRes = await pool.query(
      `SELECT category, COUNT(*)::int as count
       FROM projects
       GROUP BY category
       ORDER BY count DESC;`
    );

    const totalApps = appsCount.rows[0].count || 0;
    const acceptedApps = acceptedAppsCount.rows[0].count || 0;
    const acceptanceRate = totalApps > 0 ? Math.round((acceptedApps / totalApps) * 100) : 0;

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents: usersCount.rows[0].count,
        totalAdmins: adminCount.rows[0].count,
        totalProjects: projectsCount.rows[0].count,
        openProjects: openProjectsCount.rows[0].count,
        totalApplications: totalApps,
        acceptedApplications: acceptedApps,
        acceptanceRate,
        totalTasks: tasksCount.rows[0].count,
        completedTasks: completedTasksCount.rows[0].count,
      },
      projectsByCategory: categoryRes.rows,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/admin/users
async function getAllUsers(req, res, next) {
  try {
    const { search, role, page = 1, limit = 20 } = req.query;
    const offset = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);

    const conditions = [];
    const params = [];

    if (search) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(name ILIKE $${params.length} OR email ILIKE $${params.length} OR department ILIKE $${params.length})`);
    }

    if (role && role !== 'All') {
      params.push(role);
      conditions.push(`role = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await pool.query(`SELECT COUNT(*)::int as count FROM users ${whereClause};`, params);
    const total = countRes.rows[0].count;

    params.push(parseInt(limit, 10));
    const limitParam = `$${params.length}`;
    params.push(offset);
    const offsetParam = `$${params.length}`;

    const usersRes = await pool.query(
      `SELECT
        id, name, email, role, department, study_year, created_at,
        (SELECT COUNT(*) FROM projects WHERE owner_id = users.id)::int as projects_owned,
        (SELECT COUNT(*) FROM project_members WHERE user_id = users.id)::int as projects_joined,
        COALESCE(
          (SELECT json_agg(json_build_object('id', s.id, 'name', s.name))
           FROM skills s
           INNER JOIN user_skills us ON us.skill_id = s.id
           WHERE us.user_id = users.id), '[]'::json
        ) as skills
       FROM users
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT ${limitParam} OFFSET ${offsetParam};`,
      params
    );

    return res.status(200).json({
      success: true,
      users: usersRes.rows,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/admin/projects
async function getAllProjects(req, res, next) {
  try {
    const { search, status, category, page = 1, limit = 20 } = req.query;
    const offset = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);

    const conditions = [];
    const params = [];

    if (search) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(p.title ILIKE $${params.length} OR p.description ILIKE $${params.length})`);
    }

    if (status && status !== 'All') {
      params.push(status);
      conditions.push(`p.status = $${params.length}`);
    }

    if (category && category !== 'All') {
      params.push(category);
      conditions.push(`p.category = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await pool.query(`SELECT COUNT(*)::int as count FROM projects p ${whereClause};`, params);
    const total = countRes.rows[0].count;

    params.push(parseInt(limit, 10));
    const limitParam = `$${params.length}`;
    params.push(offset);
    const offsetParam = `$${params.length}`;

    const projectsRes = await pool.query(
      `SELECT
        p.id, p.title, p.category, p.status, p.required_team_size, p.created_at,
        u.name as owner_name, u.email as owner_email,
        (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id)::int as current_team_size,
        (SELECT COUNT(*) FROM project_applications pa WHERE pa.project_id = p.id)::int as application_count
       FROM projects p
       INNER JOIN users u ON u.id = p.owner_id
       ${whereClause}
       ORDER BY p.created_at DESC
       LIMIT ${limitParam} OFFSET ${offsetParam};`,
      params
    );

    return res.status(200).json({
      success: true,
      projects: projectsRes.rows,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/admin/users/:id/role
async function updateUserRole(req, res, next) {
  try {
    const targetUserId = parseInt(req.params.id, 10);
    const { role } = req.body;

    if (!['student', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Role must be student or admin.' });
    }

    // Prevent admin from demoting themselves
    if (targetUserId === req.user.id && role !== 'admin') {
      return res.status(400).json({ success: false, message: 'You cannot demote your own administrator account.' });
    }

    const updateRes = await pool.query(
      'UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2 RETURNING id, name, email, role;',
      [role, targetUserId]
    );

    if (updateRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    return res.status(200).json({
      success: true,
      message: `User role updated to ${role}.`,
      user: updateRes.rows[0],
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAdminStats,
  getAllUsers,
  getAllProjects,
  updateUserRole,
};
