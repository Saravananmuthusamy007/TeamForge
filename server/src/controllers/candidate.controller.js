const { pool } = require('../config/db');
const { calculateSkillOverlap } = require('../services/matching.service');

// GET /api/projects/:projectId/matches
async function getCandidateMatches(req, res, next) {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    const userId = req.user.id;

    if (isNaN(projectId)) {
      return res.status(400).json({ success: false, message: 'Invalid project ID' });
    }

    // 1. Verify project exists and requester is the project owner (or admin)
    const projectRes = await pool.query(
      `SELECT id, owner_id, title, status, required_team_size,
        COALESCE(
          (SELECT json_agg(json_build_object('id', s.id, 'name', s.name))
           FROM skills s
           INNER JOIN project_required_skills prs ON prs.skill_id = s.id
           WHERE prs.project_id = p.id), '[]'::json
        ) as skills
       FROM projects p
       WHERE id = $1;`,
      [projectId]
    );

    if (projectRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const project = projectRes.rows[0];

    if (project.owner_id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only the project owner or an administrator can view candidate discovery for this project.',
      });
    }

    // 2. Fetch eligible candidates: students who are NOT the owner and NOT already members
    const candidatesRes = await pool.query(
      `SELECT
        u.id, u.name, u.email, u.department, u.study_year, u.bio, u.github_url, u.linkedin_url,
        COALESCE(
          (SELECT json_agg(json_build_object('id', s.id, 'name', s.name))
           FROM skills s
           INNER JOIN user_skills us ON us.skill_id = s.id
           WHERE us.user_id = u.id), '[]'::json
        ) as skills,
        (SELECT status FROM project_invitations pi WHERE pi.project_id = $1 AND pi.recipient_id = u.id) as invitation_status
       FROM users u
       WHERE u.id != $2
         AND u.role = 'student'
         AND NOT EXISTS (
           SELECT 1 FROM project_members pm WHERE pm.project_id = $1 AND pm.user_id = u.id
         )
       ORDER BY u.name ASC;`,
      [projectId, project.owner_id]
    );

    // 3. Score each candidate against project required skills
    const projectSkills = project.skills || [];
    const scoredCandidates = candidatesRes.rows.map(candidate => {
      const match = calculateSkillOverlap(candidate.skills, projectSkills);
      return {
        ...candidate,
        matchPercentage: match.matchPercentage,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        matchedCount: match.matchedCount,
        totalRequired: match.totalRequired,
      };
    });

    // 4. Rank candidates: matchPercentage DESC, then name ASC
    scoredCandidates.sort((a, b) => {
      if (b.matchPercentage !== a.matchPercentage) {
        return b.matchPercentage - a.matchPercentage;
      }
      return a.name.localeCompare(b.name);
    });

    return res.status(200).json({
      success: true,
      projectId,
      projectTitle: project.title,
      projectSkills,
      candidates: scoredCandidates,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getCandidateMatches,
};
