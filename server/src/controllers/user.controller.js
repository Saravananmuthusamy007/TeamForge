const { pool } = require('../config/db');
const { getUserStreaks } = require('../services/activity.service');

// GET /api/users/profile
async function getProfile(req, res, next) {
  try {
    const userId = req.user.id;

    // Get user details
    const userRes = await pool.query(
      `SELECT id, name, email, role, department, study_year, bio, github_url, linkedin_url, created_at
       FROM users WHERE id = $1;`,
      [userId]
    );

    if (userRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const user = userRes.rows[0];

    // Get user skills
    const skillsRes = await pool.query(
      `SELECT s.id, s.name
       FROM skills s
       INNER JOIN user_skills us ON us.skill_id = s.id
       WHERE us.user_id = $1
       ORDER BY s.name ASC;`,
      [userId]
    );
    user.skills = skillsRes.rows;

    // Get projects owned
    const ownedProjectsRes = await pool.query(
      `SELECT id, title, category, status, required_team_size, created_at
       FROM projects
       WHERE owner_id = $1
       ORDER BY created_at DESC;`,
      [userId]
    );
    user.ownedProjects = ownedProjectsRes.rows;

    // Get projects member of
    const memberProjectsRes = await pool.query(
      `SELECT p.id, p.title, p.category, p.status, pm.member_role, pm.joined_at
       FROM projects p
       INNER JOIN project_members pm ON pm.project_id = p.id
       WHERE pm.user_id = $1 AND p.owner_id != $1
       ORDER BY pm.joined_at DESC;`,
      [userId]
    );
    user.memberProjects = memberProjectsRes.rows;

    return res.status(200).json({
      success: true,
      profile: user,
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/users/profile
async function updateProfile(req, res, next) {
  try {
    const userId = req.user.id;
    const { name, department, study_year, bio, github_url, linkedin_url } = req.body;

    const updateRes = await pool.query(
      `UPDATE users
       SET name = COALESCE($1, name),
           department = $2,
           study_year = $3,
           bio = $4,
           github_url = $5,
           linkedin_url = $6,
           updated_at = NOW()
       WHERE id = $7
       RETURNING id, name, email, role, department, study_year, bio, github_url, linkedin_url, updated_at;`,
      [
        name ? name.trim() : null,
        department !== undefined ? department : null,
        study_year !== undefined ? study_year : null,
        bio !== undefined ? bio : null,
        github_url !== undefined ? github_url : null,
        linkedin_url !== undefined ? linkedin_url : null,
        userId
      ]
    );

    // Fetch refreshed skills
    const skillsRes = await pool.query(
      `SELECT s.id, s.name
       FROM skills s
       INNER JOIN user_skills us ON us.skill_id = s.id
       WHERE us.user_id = $1
       ORDER BY s.name ASC;`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      profile: {
        ...updateRes.rows[0],
        skills: skillsRes.rows,
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/users/:id
async function getUserById(req, res, next) {
  try {
    const targetId = parseInt(req.params.id, 10);
    if (isNaN(targetId)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }

    const userRes = await pool.query(
      `SELECT id, name, email, department, study_year, bio, github_url, linkedin_url, created_at
       FROM users WHERE id = $1;`,
      [targetId]
    );

    if (userRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }

    const user = userRes.rows[0];

    const skillsRes = await pool.query(
      `SELECT s.id, s.name
       FROM skills s
       INNER JOIN user_skills us ON us.skill_id = s.id
       WHERE us.user_id = $1
       ORDER BY s.name ASC;`,
      [targetId]
    );
    user.skills = skillsRes.rows;

    // Public projects owned
    const ownedRes = await pool.query(
      `SELECT id, title, category, status, required_team_size, created_at
       FROM projects
       WHERE owner_id = $1
       ORDER BY created_at DESC;`,
      [targetId]
    );
    user.ownedProjects = ownedRes.rows;

    // Public projects member of
    const memberRes = await pool.query(
      `SELECT p.id, p.title, p.category, p.status, pm.member_role, pm.joined_at
       FROM projects p
       INNER JOIN project_members pm ON pm.project_id = p.id
       WHERE pm.user_id = $1 AND p.owner_id != $1
       ORDER BY pm.joined_at DESC;`,
      [targetId]
    );
    user.memberProjects = memberRes.rows;

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/users/profile/activity-streaks
async function getMyActivityStreaks(req, res, next) {
  try {
    const userId = req.user.id;
    const streaks = await getUserStreaks(userId);

    return res.status(200).json({
      success: true,
      streaks,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/users/:id/activity-streaks
async function getUserActivityStreaks(req, res, next) {
  try {
    const targetId = parseInt(req.params.id, 10);
    if (isNaN(targetId)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }

    const userCheck = await pool.query('SELECT id FROM users WHERE id = $1;', [targetId]);
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }

    const streaks = await getUserStreaks(targetId);

    // Strict privacy guarantee: strictly aggregate streak stats and daily counts returned
    return res.status(200).json({
      success: true,
      streaks,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  getUserById,
  getMyActivityStreaks,
  getUserActivityStreaks,
};
