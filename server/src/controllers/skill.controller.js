const { pool } = require('../config/db');

// GET /api/skills
async function getAllSkills(req, res, next) {
  try {
    const { rows } = await pool.query('SELECT id, name FROM skills ORDER BY name ASC;');
    return res.status(200).json({
      success: true,
      skills: rows,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/skills/user
async function getUserSkills(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT s.id, s.name
       FROM skills s
       INNER JOIN user_skills us ON us.skill_id = s.id
       WHERE us.user_id = $1
       ORDER BY s.name ASC;`,
      [req.user.id]
    );
    return res.status(200).json({
      success: true,
      skills: rows,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/skills/user
async function addUserSkill(req, res, next) {
  const client = await pool.connect();
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Skill name is required.' });
    }

    const trimmedName = name.trim();

    await client.query('BEGIN');

    // Upsert skill in master table
    const skillRes = await client.query(
      `INSERT INTO skills (name) VALUES ($1)
       ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
       RETURNING id, name;`,
      [trimmedName]
    );

    const skillId = skillRes.rows[0].id;

    // Associate with user
    await client.query(
      `INSERT INTO user_skills (user_id, skill_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, skill_id) DO NOTHING;`,
      [req.user.id, skillId]
    );

    await client.query('COMMIT');

    // Return updated skills
    const updatedSkills = await client.query(
      `SELECT s.id, s.name
       FROM skills s
       INNER JOIN user_skills us ON us.skill_id = s.id
       WHERE us.user_id = $1
       ORDER BY s.name ASC;`,
      [req.user.id]
    );

    return res.status(201).json({
      success: true,
      message: `Skill "${trimmedName}" added to your profile.`,
      skills: updatedSkills.rows,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
}

// DELETE /api/skills/user/:skillId
async function removeUserSkill(req, res, next) {
  try {
    const skillId = parseInt(req.params.skillId, 10);
    if (isNaN(skillId)) {
      return res.status(400).json({ success: false, message: 'Invalid skill ID' });
    }

    await pool.query(
      'DELETE FROM user_skills WHERE user_id = $1 AND skill_id = $2;',
      [req.user.id, skillId]
    );

    const updatedSkills = await pool.query(
      `SELECT s.id, s.name
       FROM skills s
       INNER JOIN user_skills us ON us.skill_id = s.id
       WHERE us.user_id = $1
       ORDER BY s.name ASC;`,
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      message: 'Skill removed from your profile.',
      skills: updatedSkills.rows,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAllSkills,
  getUserSkills,
  addUserSkill,
  removeUserSkill,
};
