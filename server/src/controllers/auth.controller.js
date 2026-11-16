const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

function generateToken(user) {
  const secret = process.env.JWT_SECRET || 'teamforge_dev_secret_key_change_in_production_min32chars';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    secret,
    { expiresIn }
  );
}

// POST /api/auth/register
async function register(req, res, next) {
  const client = await pool.connect();
  try {
    const { name, email, password, department, study_year, bio, skills } = req.body;

    // Check if email already registered
    const existing = await client.query('SELECT id FROM users WHERE email = $1;', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await client.query('BEGIN');

    const userRes = await client.query(
      `INSERT INTO users (name, email, password_hash, role, department, study_year, bio)
       VALUES ($1, $2, $3, 'student', $4, $5, $6)
       RETURNING id, name, email, role, department, study_year, bio, created_at;`,
      [name, email, passwordHash, department || null, study_year || null, bio || null]
    );

    const newUser = userRes.rows[0];

    // Optional initial skills
    const assignedSkills = [];
    if (Array.isArray(skills) && skills.length > 0) {
      for (const skillName of skills) {
        const trimmed = skillName.trim();
        if (!trimmed) continue;

        // Upsert skill
        const skillRes = await client.query(
          `INSERT INTO skills (name) VALUES ($1)
           ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
           RETURNING id, name;`,
          [trimmed]
        );
        const skillId = skillRes.rows[0].id;
        await client.query(
          `INSERT INTO user_skills (user_id, skill_id)
           VALUES ($1, $2)
           ON CONFLICT (user_id, skill_id) DO NOTHING;`,
          [newUser.id, skillId]
        );
        assignedSkills.push({ id: skillId, name: skillRes.rows[0].name });
      }
    }

    await client.query('COMMIT');

    const token = generateToken(newUser);

    return res.status(201).json({
      success: true,
      message: 'Registration successful! Welcome to TeamForge.',
      token,
      user: {
        ...newUser,
        skills: assignedSkills,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
}

// POST /api/auth/login
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const userRes = await pool.query(
      `SELECT id, name, email, password_hash, role, department, study_year, bio, github_url, linkedin_url, created_at
       FROM users WHERE email = $1;`,
      [email]
    );

    if (userRes.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const user = userRes.rows[0];
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Exclude password hash from response
    delete user.password_hash;

    // Fetch user's skills
    const skillsRes = await pool.query(
      `SELECT s.id, s.name
       FROM skills s
       INNER JOIN user_skills us ON us.skill_id = s.id
       WHERE us.user_id = $1
       ORDER BY s.name ASC;`,
      [user.id]
    );
    user.skills = skillsRes.rows;

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/auth/me
async function getMe(req, res, next) {
  try {
    // req.user was populated by authenticate middleware
    const skillsRes = await pool.query(
      `SELECT s.id, s.name
       FROM skills s
       INNER JOIN user_skills us ON us.skill_id = s.id
       WHERE us.user_id = $1
       ORDER BY s.name ASC;`,
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      user: {
        ...req.user,
        skills: skillsRes.rows,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  getMe,
};
