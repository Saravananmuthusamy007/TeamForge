const { pool } = require('../config/db');
const { calculateSkillOverlap } = require('../services/matching.service');

// GET /api/recommendations
async function getRecommendations(req, res, next) {
  try {
    const userId = req.user.id;

    // 1. Get current student's skills
    const userSkillsRes = await pool.query(
      `SELECT s.id, s.name
       FROM skills s
       INNER JOIN user_skills us ON us.skill_id = s.id
       WHERE us.user_id = $1;`,
      [userId]
    );
    const userSkills = userSkillsRes.rows;

    // 2. Fetch all open projects where user is not the owner and not already a member
    const projectsRes = await pool.query(
      `SELECT
        p.id, p.title, p.description, p.category, p.required_team_size, p.status, p.repo_url, p.created_at,
        u.id as owner_id, u.name as owner_name, u.department as owner_department,
        COALESCE(
          (SELECT json_agg(json_build_object('id', s.id, 'name', s.name))
           FROM skills s
           INNER JOIN project_required_skills prs ON prs.skill_id = s.id
           WHERE prs.project_id = p.id), '[]'::json
        ) as skills,
        (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id)::int as current_team_size
       FROM projects p
       INNER JOIN users u ON u.id = p.owner_id
       WHERE p.status = 'open'
         AND p.owner_id != $1
         AND NOT EXISTS (
           SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = $1
         )
       ORDER BY p.created_at DESC;`,
      [userId]
    );

    // 3. Score each project with explainable matching algorithm
    const recommendations = projectsRes.rows.map(project => {
      const match = calculateSkillOverlap(userSkills, project.skills);
      return {
        ...project,
        matchPercentage: match.matchPercentage,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        matchedCount: match.matchedCount,
        totalRequired: match.totalRequired,
        algorithm: 'Deterministic Rule-Based Overlap',
      };
    });

    // 4. Sort: Match % DESC, then created_at DESC as tie-breaker
    recommendations.sort((a, b) => {
      if (b.matchPercentage !== a.matchPercentage) {
        return b.matchPercentage - a.matchPercentage;
      }
      return new Date(b.created_at) - new Date(a.created_at);
    });

    return res.status(200).json({
      success: true,
      userSkillCount: userSkills.length,
      recommendations,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getRecommendations,
};
