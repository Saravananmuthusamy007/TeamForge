const { pool } = require('../config/db');
const { recordActivity, ACTION_TYPES } = require('../services/activity.service');

// POST /api/applications/projects/:projectId/apply
async function applyToProject(req, res, next) {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    const applicantId = req.user.id;
    const { message } = req.body;

    if (isNaN(projectId)) {
      return res.status(400).json({ success: false, message: 'Invalid project ID.' });
    }

    // 1. Fetch project info
    const projectRes = await pool.query(
      'SELECT id, title, owner_id, status, required_team_size FROM projects WHERE id = $1;',
      [projectId]
    );

    if (projectRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const project = projectRes.rows[0];

    // Rule: Owner cannot apply to their own project
    if (project.owner_id === applicantId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot apply to your own project.',
      });
    }

    // Rule: Must be an open project
    if (project.status !== 'open') {
      return res.status(400).json({
        success: false,
        message: 'This project is currently not accepting applications.',
      });
    }

    // Rule: Cannot apply if already a member
    const memberCheck = await pool.query(
      'SELECT 1 FROM project_members WHERE project_id = $1 AND user_id = $2;',
      [projectId, applicantId]
    );
    if (memberCheck.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'You are already an accepted member of this project team.',
      });
    }

    // Rule: Cannot submit duplicate application
    const appCheck = await pool.query(
      'SELECT id, status FROM project_applications WHERE project_id = $1 AND applicant_id = $2;',
      [projectId, applicantId]
    );
    if (appCheck.rows.length > 0) {
      const existingStatus = appCheck.rows[0].status;
      return res.status(409).json({
        success: false,
        message: `You have already applied to this project (Status: ${existingStatus}).`,
      });
    }

    // Insert application
    const insertRes = await pool.query(
      `INSERT INTO project_applications (project_id, applicant_id, message, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING id, project_id, applicant_id, message, status, created_at;`,
      [projectId, applicantId, message ? message.trim() : null]
    );

    // Notify project owner
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, link)
       VALUES ($1, 'application_received', $2, $3, $4);`,
      [
        project.owner_id,
        'New Project Application',
        `${req.user.name} submitted an application for "${project.title}".`,
        `/projects/${projectId}`
      ]
    );

    // Record student activity for applying
    await recordActivity({
      userId: applicantId,
      actionType: ACTION_TYPES.APPLICATION_SUBMITTED,
      entityType: 'application',
      entityId: insertRes.rows[0].id,
      metadata: { project_id: projectId, project_title: project.title }
    });

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully! The project lead will review your submission.',
      application: insertRes.rows[0],
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/applications/my-applications
async function getMyApplications(req, res, next) {
  try {
    const userId = req.user.id;

    const { rows } = await pool.query(
      `SELECT
        pa.id, pa.project_id, pa.message, pa.status, pa.created_at, pa.updated_at,
        p.title as project_title, p.category as project_category, p.status as project_status,
        u.name as owner_name, u.email as owner_email
       FROM project_applications pa
       INNER JOIN projects p ON p.id = pa.project_id
       INNER JOIN users u ON u.id = p.owner_id
       WHERE pa.applicant_id = $1
       ORDER BY pa.created_at DESC;`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      applications: rows,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/applications/projects/:projectId
async function getProjectApplications(req, res, next) {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    const userId = req.user.id;

    const projectCheck = await pool.query('SELECT owner_id FROM projects WHERE id = $1;', [projectId]);
    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    if (projectCheck.rows[0].owner_id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only the project lead can review applications.' });
    }

    const { rows } = await pool.query(
      `SELECT
        pa.id, pa.applicant_id, pa.message, pa.status, pa.created_at, pa.updated_at,
        u.name as applicant_name, u.email as applicant_email, u.department, u.study_year, u.bio, u.github_url, u.linkedin_url,
        COALESCE(
          (SELECT json_agg(json_build_object('id', s.id, 'name', s.name))
           FROM skills s
           INNER JOIN user_skills us ON us.skill_id = s.id
           WHERE us.user_id = u.id), '[]'::json
        ) as skills
       FROM project_applications pa
       INNER JOIN users u ON u.id = pa.applicant_id
       WHERE pa.project_id = $1
       ORDER BY pa.created_at DESC;`,
      [projectId]
    );

    return res.status(200).json({
      success: true,
      applications: rows,
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/applications/:id/status (Accept or Reject with atomic transaction)
async function updateApplicationStatus(req, res, next) {
  const client = await pool.connect();
  try {
    const applicationId = parseInt(req.params.id, 10);
    const { status, member_role = 'Collaborator' } = req.body;
    const userId = req.user.id;

    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be accepted or rejected.' });
    }

    await client.query('BEGIN');

    // 1. Fetch application details with row lock
    const appRes = await client.query(
      `SELECT pa.id, pa.project_id, pa.applicant_id, pa.status as current_status,
              p.title as project_title, p.owner_id, p.required_team_size, p.status as project_status
       FROM project_applications pa
       INNER JOIN projects p ON p.id = pa.project_id
       WHERE pa.id = $1 FOR UPDATE;`,
      [applicationId]
    );

    if (appRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    const app = appRes.rows[0];

    // Verify requester is project owner (or admin)
    if (app.owner_id !== userId && req.user.role !== 'admin') {
      await client.query('ROLLBACK');
      return res.status(403).json({ success: false, message: 'Not authorized to manage this application.' });
    }

    if (app.current_status !== 'pending') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: `This application has already been ${app.current_status}.`,
      });
    }

    if (status === 'accepted') {
      // 2. Lock project row to prevent race conditions on concurrent capacity
      const projectLock = await client.query(
        'SELECT id, required_team_size, status FROM projects WHERE id = $1 FOR UPDATE;',
        [app.project_id]
      );
      const project = projectLock.rows[0];

      // 3. Count current members
      const memberCountRes = await client.query(
        'SELECT COUNT(*)::int as count FROM project_members WHERE project_id = $1;',
        [app.project_id]
      );
      const currentTeamSize = memberCountRes.rows[0].count;

      if (currentTeamSize >= project.required_team_size) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          message: `Cannot accept application: Team capacity (${project.required_team_size} members) is already full.`,
        });
      }

      // 4. Update application status
      await client.query(
        `UPDATE project_applications
         SET status = 'accepted', updated_at = NOW()
         WHERE id = $1;`,
        [applicationId]
      );

      // 5. Insert member into project_members
      await client.query(
        `INSERT INTO project_members (project_id, user_id, member_role, joined_at)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (project_id, user_id) DO NOTHING;`,
        [app.project_id, app.applicant_id, member_role.trim()]
      );

      // 6. Check if team is now full; if so, update project status to 'in_progress'
      if (currentTeamSize + 1 >= project.required_team_size) {
        await client.query(
          `UPDATE projects SET status = 'in_progress', updated_at = NOW() WHERE id = $1;`,
          [app.project_id]
        );
      }

      // 7. Send notification to applicant
      await client.query(
        `INSERT INTO notifications (user_id, type, title, message, link)
         VALUES ($1, 'application_accepted', 'Application Accepted! 🎉', $2, $3);`,
        [
          app.applicant_id,
          `Congratulations! Your application to join "${app.project_title}" as ${member_role} was accepted.`,
          `/projects/${app.project_id}`
        ]
      );

      // Record activity for applicant joining team
      await recordActivity({
        userId: app.applicant_id,
        actionType: ACTION_TYPES.TEAM_JOINED,
        entityType: 'project',
        entityId: app.project_id,
        metadata: { project_title: app.project_title, role: member_role },
        client
      });
    } else {
      // Rejected
      await client.query(
        `UPDATE project_applications
         SET status = 'rejected', updated_at = NOW()
         WHERE id = $1;`,
        [applicationId]
      );

      await client.query(
        `INSERT INTO notifications (user_id, type, title, message, link)
         VALUES ($1, 'application_rejected', 'Application Status Update', $2, $3);`,
        [
          app.applicant_id,
          `Your application for "${app.project_title}" was not selected. Keep exploring other opportunities!`,
          `/projects`
        ]
      );
    }

    await client.query('COMMIT');

    return res.status(200).json({
      success: true,
      message: `Application successfully ${status}.`,
      status,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
}

module.exports = {
  applyToProject,
  getMyApplications,
  getProjectApplications,
  updateApplicationStatus,
};
