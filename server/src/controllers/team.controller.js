const { pool } = require('../config/db');

// GET /api/teams/projects/:projectId/members
async function getProjectMembers(req, res, next) {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    if (isNaN(projectId)) {
      return res.status(400).json({ success: false, message: 'Invalid project ID.' });
    }

    const { rows } = await pool.query(
      `SELECT
        pm.project_id, pm.user_id, pm.member_role, pm.joined_at,
        u.name, u.email, u.department, u.study_year, u.bio, u.github_url, u.linkedin_url,
        COALESCE(
          (SELECT json_agg(json_build_object('id', s.id, 'name', s.name))
           FROM skills s
           INNER JOIN user_skills us ON us.skill_id = s.id
           WHERE us.user_id = u.id), '[]'::json
        ) as skills
       FROM project_members pm
       INNER JOIN users u ON u.id = pm.user_id
       WHERE pm.project_id = $1
       ORDER BY pm.joined_at ASC;`,
      [projectId]
    );

    return res.status(200).json({
      success: true,
      members: rows,
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/teams/projects/:projectId/members/:userId
async function removeProjectMember(req, res, next) {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    const targetUserId = parseInt(req.params.userId, 10);
    const currentUserId = req.user.id;

    const projectRes = await pool.query('SELECT owner_id FROM projects WHERE id = $1;', [projectId]);
    if (projectRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const isOwner = projectRes.rows[0].owner_id === currentUserId;
    const isSelf = targetUserId === currentUserId;

    if (!isOwner && !isSelf && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to remove members from this team.' });
    }

    // Owner cannot be removed as a member
    if (targetUserId === projectRes.rows[0].owner_id) {
      return res.status(400).json({ success: false, message: 'The project owner cannot be removed from the team.' });
    }

    await pool.query(
      'DELETE FROM project_members WHERE project_id = $1 AND user_id = $2;',
      [projectId, targetUserId]
    );

    // Unassign tasks from this user in this project
    await pool.query(
      'UPDATE project_tasks SET assigned_to = NULL WHERE project_id = $1 AND assigned_to = $2;',
      [projectId, targetUserId]
    );

    return res.status(200).json({
      success: true,
      message: 'Team member removed successfully.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProjectMembers,
  removeProjectMember,
};
