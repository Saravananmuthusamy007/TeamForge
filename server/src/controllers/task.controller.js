const { pool } = require('../config/db');
const { recordActivity, ACTION_TYPES } = require('../services/activity.service');

// Helper to verify user is a project member or owner
async function verifyProjectAccess(projectId, userId) {
  const res = await pool.query(
    `SELECT p.id, p.title, p.owner_id,
            (SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = $2) as is_member
     FROM projects p WHERE p.id = $1;`,
    [projectId, userId]
  );
  if (res.rows.length === 0) return null;
  const project = res.rows[0];
  return {
    exists: true,
    title: project.title,
    owner_id: project.owner_id,
    isOwner: project.owner_id === userId,
    isMember: Boolean(project.is_member) || project.owner_id === userId,
  };
}

// GET /api/tasks/projects/:projectId
async function getProjectTasks(req, res, next) {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    const userId = req.user.id;

    if (isNaN(projectId)) {
      return res.status(400).json({ success: false, message: 'Invalid project ID.' });
    }

    const access = await verifyProjectAccess(projectId, userId);
    if (!access) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    if (!access.isMember && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only team members can view project tasks.' });
    }

    const { rows } = await pool.query(
      `SELECT
        t.id, t.project_id, t.title, t.description, t.priority, t.status, t.due_date, t.completed_at, t.created_at, t.updated_at,
        t.assigned_to,
        u_assignee.name as assignee_name, u_assignee.email as assignee_email,
        t.created_by,
        u_creator.name as creator_name,
        CASE
          WHEN t.due_date IS NOT NULL AND t.due_date < CURRENT_DATE AND t.status != 'Completed' THEN true
          ELSE false
        END as is_overdue
       FROM project_tasks t
       LEFT JOIN users u_assignee ON u_assignee.id = t.assigned_to
       LEFT JOIN users u_creator ON u_creator.id = t.created_by
       WHERE t.project_id = $1
       ORDER BY
         CASE t.priority
           WHEN 'High' THEN 1
           WHEN 'Medium' THEN 2
           WHEN 'Low' THEN 3
           ELSE 4
         END,
         t.due_date ASC NULLS LAST;`,
      [projectId]
    );

    return res.status(200).json({
      success: true,
      tasks: rows,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/tasks
async function createTask(req, res, next) {
  const client = await pool.connect();
  try {
    const userId = req.user.id;
    const { project_id, title, description, priority, status, assigned_to, due_date } = req.body;

    const access = await verifyProjectAccess(project_id, userId);
    if (!access) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    if (!access.isMember && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only accepted team members can create tasks.' });
    }

    // Assignment validation: assigned_to must be an active project member
    if (assigned_to) {
      const assignCheck = await client.query(
        'SELECT 1 FROM project_members WHERE project_id = $1 AND user_id = $2;',
        [project_id, assigned_to]
      );
      if (assignCheck.rows.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'The assigned user must be an active member of this project team.',
        });
      }
    }

    const taskStatus = status || 'To Do';
    const isCompleted = taskStatus === 'Completed';

    await client.query('BEGIN');

    const insertRes = await client.query(
      `INSERT INTO project_tasks (project_id, assigned_to, created_by, title, description, priority, status, due_date, completed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *;`,
      [
        project_id,
        assigned_to || null,
        userId,
        title.trim(),
        description ? description.trim() : null,
        priority || 'Medium',
        taskStatus,
        due_date || null,
        isCompleted ? new Date() : null
      ]
    );

    const newTask = insertRes.rows[0];

    // Rich notification to assignee if assigned to someone else
    if (assigned_to && assigned_to !== userId) {
      await client.query(
        `INSERT INTO notifications (user_id, type, title, message, link)
         VALUES ($1, 'task_assigned', 'New Task Assigned 📋', $2, $3);`,
        [
          assigned_to,
          `${req.user.name} assigned you to task "${newTask.title}" in project "${access.title}".`,
          `/projects/${project_id}/tasks`
        ]
      );
    }

    // Record activity for student creating the task
    await recordActivity({
      userId,
      actionType: ACTION_TYPES.TASK_CREATED,
      entityType: 'task',
      entityId: newTask.id,
      metadata: { title: newTask.title, project_id },
      client
    });

    await client.query('COMMIT');

    // Fetch complete task view with joined names
    const fullTaskRes = await pool.query(
      `SELECT
        t.id, t.project_id, t.title, t.description, t.priority, t.status, t.due_date, t.completed_at, t.created_at, t.updated_at,
        t.assigned_to,
        u_assignee.name as assignee_name, u_assignee.email as assignee_email,
        t.created_by,
        u_creator.name as creator_name,
        CASE
          WHEN t.due_date IS NOT NULL AND t.due_date < CURRENT_DATE AND t.status != 'Completed' THEN true
          ELSE false
        END as is_overdue
       FROM project_tasks t
       LEFT JOIN users u_assignee ON u_assignee.id = t.assigned_to
       LEFT JOIN users u_creator ON u_creator.id = t.created_by
       WHERE t.id = $1;`,
      [newTask.id]
    );

    return res.status(201).json({
      success: true,
      message: 'Task created successfully!',
      task: fullTaskRes.rows[0] || newTask,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
}

// PUT /api/tasks/:id
async function updateTask(req, res, next) {
  const client = await pool.connect();
  try {
    const taskId = parseInt(req.params.id, 10);
    const userId = req.user.id;
    const { title, description, priority, status, assigned_to, due_date } = req.body;

    if (isNaN(taskId)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID.' });
    }

    const taskRes = await client.query(
      `SELECT t.*, p.title as project_title, p.owner_id
       FROM project_tasks t
       INNER JOIN projects p ON p.id = t.project_id
       WHERE t.id = $1;`,
      [taskId]
    );

    if (taskRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const task = taskRes.rows[0];
    const isOwner = task.owner_id === userId || req.user.role === 'admin';
    const isAssignee = task.assigned_to === userId;

    // Check project membership
    const memberCheck = await client.query(
      'SELECT 1 FROM project_members WHERE project_id = $1 AND user_id = $2;',
      [task.project_id, userId]
    );
    const isMember = memberCheck.rows.length > 0 || isOwner;

    if (!isMember) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify tasks for this project.' });
    }

    // Role-based authorization rules:
    // 1. Only the assigned user or project owner/admin can modify or transition the task
    if (!isOwner && !isAssignee) {
      return res.status(403).json({
        success: false,
        message: 'Only the assigned collaborator or project lead can modify this task.',
      });
    }

    // 2. An assignee who is NOT owner/admin can ONLY transition the task status
    if (!isOwner && isAssignee) {
      if (title !== undefined || description !== undefined || priority !== undefined || assigned_to !== undefined || due_date !== undefined) {
        return res.status(403).json({
          success: false,
          message: 'Task assignees may only update task progress status.',
        });
      }
    }

    // 3. Status transition rules & completion timestamp handling
    let newCompletedAt = task.completed_at;
    let statusActivityType = null;

    if (status !== undefined && status !== task.status) {
      const validStatuses = ['To Do', 'In Progress', 'Completed'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
        });
      }

      if (status === 'Completed') {
        newCompletedAt = new Date();
        statusActivityType = ACTION_TYPES.TASK_COMPLETED;
      } else if (task.status === 'Completed' && status !== 'Completed') {
        // Reopening completed task
        newCompletedAt = null;
      } else if (task.status === 'To Do' && status === 'In Progress') {
        // Starting task
        statusActivityType = ACTION_TYPES.TASK_STARTED;
      }
    }

    // 4. Verify new assignee is an active team member
    let reassignNotificationNeeded = false;
    let targetAssigneeId = task.assigned_to;

    if (assigned_to !== undefined) {
      if (assigned_to !== null) {
        const assignCheck = await client.query(
          'SELECT 1 FROM project_members WHERE project_id = $1 AND user_id = $2;',
          [task.project_id, assigned_to]
        );
        if (assignCheck.rows.length === 0) {
          return res.status(400).json({
            success: false,
            message: 'The assigned user must be an active member of this project.',
          });
        }
        targetAssigneeId = assigned_to;
        if (assigned_to !== task.assigned_to && assigned_to !== userId) {
          reassignNotificationNeeded = true;
        }
      } else {
        targetAssigneeId = null;
      }
    }

    await client.query('BEGIN');

    const setClauses = [];
    const values = [];
    let paramIdx = 1;

    if (title !== undefined) {
      setClauses.push(`title = $${paramIdx++}`);
      values.push(title.trim());
    }

    if (description !== undefined) {
      setClauses.push(`description = $${paramIdx++}`);
      values.push(description && description.trim() !== '' ? description.trim() : null);
    }

    if (priority !== undefined) {
      setClauses.push(`priority = $${paramIdx++}`);
      values.push(priority);
    }

    if (status !== undefined) {
      setClauses.push(`status = $${paramIdx++}`);
      values.push(status);
    }

    if (assigned_to !== undefined) {
      setClauses.push(`assigned_to = $${paramIdx++}`);
      values.push(targetAssigneeId);
    }

    if (due_date !== undefined) {
      setClauses.push(`due_date = $${paramIdx++}`);
      values.push(due_date ? due_date : null);
    }

    if (status !== undefined && status !== task.status) {
      setClauses.push(`completed_at = $${paramIdx++}`);
      values.push(newCompletedAt);
    }

    setClauses.push(`updated_at = NOW()`);
    values.push(taskId);

    const updateRes = await client.query(
      `UPDATE project_tasks
       SET ${setClauses.join(', ')}
       WHERE id = $${paramIdx}
       RETURNING *;`,
      values
    );

    const updatedTask = updateRes.rows[0];

    // Notification for newly reassigned member
    if (reassignNotificationNeeded && targetAssigneeId) {
      await client.query(
        `INSERT INTO notifications (user_id, type, title, message, link)
         VALUES ($1, 'task_assigned', 'Task Assigned 📋', $2, $3);`,
        [
          targetAssigneeId,
          `${req.user.name} assigned you to task "${updatedTask.title}" in project "${task.project_title}".`,
          `/projects/${task.project_id}/tasks`
        ]
      );
    }

    // Log meaningful activity if task was started or completed
    if (statusActivityType) {
      await recordActivity({
        userId,
        actionType: statusActivityType,
        entityType: 'task',
        entityId: taskId,
        metadata: { title: updatedTask.title, project_id: task.project_id, status: updatedTask.status },
        client
      });
    }

    await client.query('COMMIT');

    // Return refreshed task with joined creator/assignee names
    const fullTaskRes = await pool.query(
      `SELECT
        t.id, t.project_id, t.title, t.description, t.priority, t.status, t.due_date, t.completed_at, t.created_at, t.updated_at,
        t.assigned_to,
        u_assignee.name as assignee_name, u_assignee.email as assignee_email,
        t.created_by,
        u_creator.name as creator_name,
        CASE
          WHEN t.due_date IS NOT NULL AND t.due_date < CURRENT_DATE AND t.status != 'Completed' THEN true
          ELSE false
        END as is_overdue
       FROM project_tasks t
       LEFT JOIN users u_assignee ON u_assignee.id = t.assigned_to
       LEFT JOIN users u_creator ON u_creator.id = t.created_by
       WHERE t.id = $1;`,
      [taskId]
    );

    return res.status(200).json({
      success: true,
      message: 'Task updated successfully.',
      task: fullTaskRes.rows[0] || updatedTask,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
}

// DELETE /api/tasks/:id
async function deleteTask(req, res, next) {
  try {
    const taskId = parseInt(req.params.id, 10);
    const userId = req.user.id;

    const taskRes = await pool.query(
      `SELECT t.id, t.created_by, p.owner_id
       FROM project_tasks t
       INNER JOIN projects p ON p.id = t.project_id
       WHERE t.id = $1;`,
      [taskId]
    );

    if (taskRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const task = taskRes.rows[0];
    if (task.owner_id !== userId && task.created_by !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this task.' });
    }

    await pool.query('DELETE FROM project_tasks WHERE id = $1;', [taskId]);

    return res.status(200).json({
      success: true,
      message: 'Task deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProjectTasks,
  createTask,
  updateTask,
  deleteTask,
};
