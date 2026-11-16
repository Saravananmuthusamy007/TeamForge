const { pool } = require('../config/db');
const { recordActivity, ACTION_TYPES } = require('../services/activity.service');

// GET /api/projects
async function getProjects(req, res, next) {
  try {
    const { search, category, status, skill, page = 1, limit = 12 } = req.query;
    const offset = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);

    const conditions = [];
    const params = [];

    if (search) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(p.title ILIKE $${params.length} OR p.description ILIKE $${params.length})`);
    }

    if (category && category !== 'All') {
      params.push(category);
      conditions.push(`p.category = $${params.length}`);
    }

    if (status && status !== 'All') {
      params.push(status);
      conditions.push(`p.status = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Count total query
    const countQuery = `SELECT COUNT(*) FROM projects p ${whereClause};`;
    const countRes = await pool.query(countQuery, params);
    const totalProjects = parseInt(countRes.rows[0].count, 10);

    // Main query
    params.push(parseInt(limit, 10));
    const limitParam = `$${params.length}`;
    params.push(offset);
    const offsetParam = `$${params.length}`;

    const projectsQuery = `
      SELECT
        p.id, p.title, p.description, p.category, p.required_team_size, p.status, p.repo_url, p.created_at,
        u.id as owner_id, u.name as owner_name, u.email as owner_email, u.department as owner_department,
        COALESCE(
          (SELECT json_agg(json_build_object('id', s.id, 'name', s.name))
           FROM skills s
           INNER JOIN project_required_skills prs ON prs.skill_id = s.id
           WHERE prs.project_id = p.id), '[]'::json
        ) as skills,
        (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id)::int as current_team_size
      FROM projects p
      INNER JOIN users u ON u.id = p.owner_id
      ${whereClause}
      ORDER BY p.created_at DESC
      LIMIT ${limitParam} OFFSET ${offsetParam};
    `;

    const { rows } = await pool.query(projectsQuery, params);

    return res.status(200).json({
      success: true,
      projects: rows,
      pagination: {
        total: totalProjects,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(totalProjects / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/projects/:id
async function getProjectById(req, res, next) {
  try {
    const projectId = parseInt(req.params.id, 10);
    if (isNaN(projectId)) {
      return res.status(400).json({ success: false, message: 'Invalid project ID' });
    }

    const projectQuery = `
      SELECT
        p.id, p.title, p.description, p.category, p.required_team_size, p.status, p.repo_url, p.created_at, p.updated_at,
        u.id as owner_id, u.name as owner_name, u.email as owner_email, u.department as owner_department, u.bio as owner_bio,
        COALESCE(
          (SELECT json_agg(json_build_object('id', s.id, 'name', s.name))
           FROM skills s
           INNER JOIN project_required_skills prs ON prs.skill_id = s.id
           WHERE prs.project_id = p.id), '[]'::json
        ) as skills,
        (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id)::int as current_team_size
      FROM projects p
      INNER JOIN users u ON u.id = p.owner_id
      WHERE p.id = $1;
    `;

    const projectRes = await pool.query(projectQuery, [projectId]);
    if (projectRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const project = projectRes.rows[0];

    // Fetch team members
    const membersRes = await pool.query(
      `SELECT pm.user_id, pm.member_role, pm.joined_at, u.name, u.email, u.department, u.study_year, u.github_url, u.linkedin_url
       FROM project_members pm
       INNER JOIN users u ON u.id = pm.user_id
       WHERE pm.project_id = $1
       ORDER BY pm.joined_at ASC;`,
      [projectId]
    );
    project.members = membersRes.rows;

    // Determine current user's relationship to project
    const currentUserId = req.user ? req.user.id : null;
    project.isOwner = currentUserId === project.owner_id;
    project.isMember = membersRes.rows.some(m => m.user_id === currentUserId);

    // If user is authenticated, check if they have a pending application
    if (currentUserId && !project.isOwner && !project.isMember) {
      const appRes = await pool.query(
        'SELECT id, status FROM project_applications WHERE project_id = $1 AND applicant_id = $2;',
        [projectId, currentUserId]
      );
      project.userApplication = appRes.rows[0] || null;
    }

    return res.status(200).json({
      success: true,
      project,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/projects
async function createProject(req, res, next) {
  const client = await pool.connect();
  try {
    const { title, description, category, required_team_size, skills, repo_url } = req.body;
    const ownerId = req.user.id;

    await client.query('BEGIN');

    // 1. Insert Project
    const projectRes = await client.query(
      `INSERT INTO projects (owner_id, title, description, category, required_team_size, status, repo_url)
       VALUES ($1, $2, $3, $4, $5, 'open', $6)
       RETURNING id, title, description, category, required_team_size, status, repo_url, created_at;`,
      [ownerId, title.trim(), description.trim(), category, required_team_size, repo_url ? repo_url.trim() : null]
    );

    const project = projectRes.rows[0];

    // 2. Attach required skills
    const projectSkills = [];
    if (Array.isArray(skills)) {
      for (const sName of skills) {
        const trimmed = sName.trim();
        if (!trimmed) continue;

        const skillRes = await client.query(
          `INSERT INTO skills (name) VALUES ($1)
           ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
           RETURNING id, name;`,
          [trimmed]
        );
        const skillId = skillRes.rows[0].id;

        await client.query(
          `INSERT INTO project_required_skills (project_id, skill_id)
           VALUES ($1, $2)
           ON CONFLICT DO NOTHING;`,
          [project.id, skillId]
        );
        projectSkills.push({ id: skillId, name: skillRes.rows[0].name });
      }
    }

    // 3. Atomically add owner as Project Lead
    await client.query(
      `INSERT INTO project_members (project_id, user_id, member_role, joined_at)
       VALUES ($1, $2, 'Project Lead', NOW());`,
      [project.id, ownerId]
    );

    // Record meaningful activity
    await recordActivity({
      userId: ownerId,
      actionType: ACTION_TYPES.PROJECT_CREATED,
      entityType: 'project',
      entityId: project.id,
      metadata: { title: project.title, category: project.category },
      client
    });

    await client.query('COMMIT');

    return res.status(201).json({
      success: true,
      message: 'Project created successfully!',
      project: {
        ...project,
        skills: projectSkills,
        current_team_size: 1,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
}

// PUT /api/projects/:id
async function updateProject(req, res, next) {
  const client = await pool.connect();
  try {
    const projectId = parseInt(req.params.id, 10);
    const userId = req.user.id;
    const { title, description, category, required_team_size, status, repo_url, skills } = req.body;

    const checkRes = await client.query('SELECT owner_id FROM projects WHERE id = $1;', [projectId]);
    if (checkRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    // Must be project owner or admin
    if (checkRes.rows[0].owner_id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'You are not authorized to edit this project.' });
    }

    await client.query('BEGIN');

    const updateRes = await client.query(
      `UPDATE projects
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           category = COALESCE($3, category),
           required_team_size = COALESCE($4, required_team_size),
           status = COALESCE($5, status),
           repo_url = $6,
           updated_at = NOW()
       WHERE id = $7
       RETURNING *;`,
      [
        title ? title.trim() : null,
        description ? description.trim() : null,
        category || null,
        required_team_size || null,
        status || null,
        repo_url !== undefined ? (repo_url ? repo_url.trim() : null) : null,
        projectId
      ]
    );

    // Update skills if provided
    if (Array.isArray(skills)) {
      await client.query('DELETE FROM project_required_skills WHERE project_id = $1;', [projectId]);
      for (const sName of skills) {
        const trimmed = sName.trim();
        if (!trimmed) continue;
        const skillRes = await client.query(
          `INSERT INTO skills (name) VALUES ($1)
           ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
           RETURNING id, name;`,
          [trimmed]
        );
        await client.query(
          'INSERT INTO project_required_skills (project_id, skill_id) VALUES ($1, $2) ON CONFLICT DO NOTHING;',
          [projectId, skillRes.rows[0].id]
        );
      }
    }

    await client.query('COMMIT');

    return res.status(200).json({
      success: true,
      message: 'Project updated successfully.',
      project: updateRes.rows[0],
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
}

// DELETE /api/projects/:id
async function deleteProject(req, res, next) {
  try {
    const projectId = parseInt(req.params.id, 10);
    const userId = req.user.id;

    const checkRes = await pool.query('SELECT owner_id FROM projects WHERE id = $1;', [projectId]);
    if (checkRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    if (checkRes.rows[0].owner_id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'You are not authorized to delete this project.' });
    }

    await pool.query('DELETE FROM projects WHERE id = $1;', [projectId]);

    return res.status(200).json({
      success: true,
      message: 'Project deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/projects/user/my-projects
async function getMyProjects(req, res, next) {
  try {
    const userId = req.user.id;

    // Projects owned by user
    const ownedRes = await pool.query(
      `SELECT
        p.id, p.title, p.description, p.category, p.required_team_size, p.status, p.repo_url, p.created_at,
        (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id)::int as current_team_size,
        (SELECT COUNT(*) FROM project_applications pa WHERE pa.project_id = p.id AND pa.status = 'pending')::int as pending_applications_count,
        COALESCE(
          (SELECT json_agg(json_build_object('id', s.id, 'name', s.name))
           FROM skills s
           INNER JOIN project_required_skills prs ON prs.skill_id = s.id
           WHERE prs.project_id = p.id), '[]'::json
        ) as skills
       FROM projects p
       WHERE p.owner_id = $1
       ORDER BY p.created_at DESC;`,
      [userId]
    );

    // Projects joined by user
    const joinedRes = await pool.query(
      `SELECT
        p.id, p.title, p.description, p.category, p.required_team_size, p.status, p.created_at,
        pm.member_role, pm.joined_at,
        u.name as owner_name,
        (SELECT COUNT(*) FROM project_members pm2 WHERE pm2.project_id = p.id)::int as current_team_size
       FROM projects p
       INNER JOIN project_members pm ON pm.project_id = p.id
       INNER JOIN users u ON u.id = p.owner_id
       WHERE pm.user_id = $1 AND p.owner_id != $1
       ORDER BY pm.joined_at DESC;`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      ownedProjects: ownedRes.rows,
      joinedProjects: joinedRes.rows,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  getMyProjects,
};
