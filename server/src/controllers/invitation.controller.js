const { pool } = require('../config/db');
const { recordActivity, ACTION_TYPES } = require('../services/activity.service');

// POST /api/invitations
async function sendInvitation(req, res, next) {
  try {
    const senderId = req.user.id;
    const { project_id, recipient_id, message } = req.body;

    if (!project_id || !recipient_id) {
      return res.status(400).json({ success: false, message: 'project_id and recipient_id are required.' });
    }

    // 1. Verify sender is project owner (or admin)
    const projectRes = await pool.query(
      'SELECT id, title, owner_id, status, required_team_size FROM projects WHERE id = $1;',
      [project_id]
    );

    if (projectRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const project = projectRes.rows[0];

    if (project.owner_id !== senderId && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only the project lead can invite teammates.' });
    }

    if (recipient_id === senderId) {
      return res.status(400).json({ success: false, message: 'You cannot invite yourself.' });
    }

    // 2. Check if recipient is already a member
    const memberCheck = await pool.query(
      'SELECT 1 FROM project_members WHERE project_id = $1 AND user_id = $2;',
      [project_id, recipient_id]
    );
    if (memberCheck.rows.length > 0) {
      return res.status(400).json({ success: false, message: 'This student is already a member of this project.' });
    }

    // 3. Check for existing pending invitation
    const existingInv = await pool.query(
      'SELECT id, status FROM project_invitations WHERE project_id = $1 AND recipient_id = $2;',
      [project_id, recipient_id]
    );
    if (existingInv.rows.length > 0 && existingInv.rows[0].status === 'pending') {
      return res.status(409).json({ success: false, message: 'An active invitation has already been sent to this student.' });
    }

    // 4. Upsert invitation
    const invRes = await pool.query(
      `INSERT INTO project_invitations (project_id, sender_id, recipient_id, message, status, updated_at)
       VALUES ($1, $2, $3, $4, 'pending', NOW())
       ON CONFLICT (project_id, recipient_id)
       DO UPDATE SET message = EXCLUDED.message, status = 'pending', updated_at = NOW()
       RETURNING id, project_id, sender_id, recipient_id, message, status, created_at;`,
      [project_id, senderId, recipient_id, message ? message.trim() : null]
    );

    // 5. Create notification for recipient
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, link)
       VALUES ($1, 'invitation_received', 'Team Invitation Received! ✉️', $2, $3);`,
      [
        recipient_id,
        `${req.user.name} invited you to collaborate on "${project.title}".`,
        `/dashboard`
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Invitation sent successfully!',
      invitation: invRes.rows[0],
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/invitations/received
async function getReceivedInvitations(req, res, next) {
  try {
    const userId = req.user.id;

    const { rows } = await pool.query(
      `SELECT
        pi.id, pi.project_id, pi.message, pi.status, pi.created_at,
        p.title as project_title, p.category as project_category, p.description as project_description,
        u.id as sender_id, u.name as sender_name, u.email as sender_email,
        u.department as sender_department, u.study_year as sender_study_year, u.bio as sender_bio,
        u.github_url as sender_github_url, u.linkedin_url as sender_linkedin_url,
        COALESCE(
          (SELECT json_agg(json_build_object('id', s.id, 'name', s.name))
           FROM skills s
           INNER JOIN user_skills us ON us.skill_id = s.id
           WHERE us.user_id = u.id), '[]'::json
        ) as sender_skills,
        COALESCE(
          (SELECT json_agg(json_build_object('id', s.id, 'name', s.name))
           FROM skills s
           INNER JOIN project_required_skills prs ON prs.skill_id = s.id
           WHERE prs.project_id = p.id), '[]'::json
        ) as skills
       FROM project_invitations pi
       INNER JOIN projects p ON p.id = pi.project_id
       INNER JOIN users u ON u.id = pi.sender_id
       WHERE pi.recipient_id = $1
       ORDER BY pi.created_at DESC;`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      invitations: rows,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/invitations/sent
async function getSentInvitations(req, res, next) {
  try {
    const userId = req.user.id;

    const { rows } = await pool.query(
      `SELECT
        pi.id, pi.project_id, pi.recipient_id, pi.message, pi.status, pi.created_at,
        p.title as project_title,
        u.name as recipient_name, u.email as recipient_email, u.department as recipient_department
       FROM project_invitations pi
       INNER JOIN projects p ON p.id = pi.project_id
       INNER JOIN users u ON u.id = pi.recipient_id
       WHERE pi.sender_id = $1
       ORDER BY pi.created_at DESC;`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      invitations: rows,
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/invitations/:id/status (Accept or Reject)
async function updateInvitationStatus(req, res, next) {
  const client = await pool.connect();
  try {
    const invitationId = parseInt(req.params.id, 10);
    const { status } = req.body;
    const userId = req.user.id;

    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be accepted or rejected.' });
    }

    await client.query('BEGIN');

    // 1. Fetch invitation with lock
    const invRes = await client.query(
      `SELECT pi.id, pi.project_id, pi.recipient_id, pi.sender_id, pi.status as current_status,
              p.title as project_title, p.required_team_size, p.status as project_status, p.owner_id
       FROM project_invitations pi
       INNER JOIN projects p ON p.id = pi.project_id
       WHERE pi.id = $1 FOR UPDATE;`,
      [invitationId]
    );

    if (invRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Invitation not found.' });
    }

    const inv = invRes.rows[0];

    // Verify authenticated user is the intended recipient
    if (inv.recipient_id !== userId) {
      await client.query('ROLLBACK');
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to respond to this invitation.',
      });
    }

    if (inv.current_status !== 'pending') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: `This invitation was already ${inv.current_status}.`,
      });
    }

    if (status === 'accepted') {
      // 2. Lock project row
      const projectLock = await client.query(
        'SELECT id, required_team_size, status FROM projects WHERE id = $1 FOR UPDATE;',
        [inv.project_id]
      );
      const project = projectLock.rows[0];

      // 3. Count current members
      const countRes = await client.query(
        'SELECT COUNT(*)::int as count FROM project_members WHERE project_id = $1;',
        [inv.project_id]
      );
      const currentTeamSize = countRes.rows[0].count;

      if (currentTeamSize >= project.required_team_size) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          message: `Cannot join project: Team is already at full capacity (${project.required_team_size} members).`,
        });
      }

      // 4. Update invitation status
      await client.query(
        'UPDATE project_invitations SET status = $1, updated_at = NOW() WHERE id = $2;',
        ['accepted', invitationId]
      );

      // 5. Insert into project_members
      await client.query(
        `INSERT INTO project_members (project_id, user_id, member_role, joined_at)
         VALUES ($1, $2, 'Teammate', NOW())
         ON CONFLICT (project_id, user_id) DO NOTHING;`,
        [inv.project_id, userId]
      );

      // 6. Check if team capacity now reached
      if (currentTeamSize + 1 >= project.required_team_size) {
        await client.query(
          "UPDATE projects SET status = 'in_progress', updated_at = NOW() WHERE id = $1;",
          [inv.project_id]
        );
      }

      // 7. Notify sender (project lead)
      await client.query(
        `INSERT INTO notifications (user_id, type, title, message, link)
         VALUES ($1, 'invitation_accepted', 'Invitation Accepted! 🤝', $2, $3);`,
        [
          inv.sender_id,
          `${req.user.name} accepted your invitation to join "${inv.project_title}".`,
          `/projects/${inv.project_id}`
        ]
      );

      // Record activity for student joining team via invitation
      await recordActivity({
        userId,
        actionType: ACTION_TYPES.TEAM_JOINED,
        entityType: 'project',
        entityId: inv.project_id,
        metadata: { project_title: inv.project_title, role: 'Teammate' },
        client
      });
    } else {
      // Rejected
      await client.query(
        'UPDATE project_invitations SET status = $1, updated_at = NOW() WHERE id = $2;',
        ['rejected', invitationId]
      );

      await client.query(
        `INSERT INTO notifications (user_id, type, title, message, link)
         VALUES ($1, 'invitation_rejected', 'Invitation Declined', $2, $3);`,
        [
          inv.sender_id,
          `${req.user.name} declined the invitation to join "${inv.project_title}".`,
          `/projects/${inv.project_id}`
        ]
      );
    }

    await client.query('COMMIT');

    return res.status(200).json({
      success: true,
      message: `Invitation successfully ${status}.`,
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
  sendInvitation,
  getReceivedInvitations,
  getSentInvitations,
  updateInvitationStatus,
};
