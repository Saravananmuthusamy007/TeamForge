const { pool } = require('../config/db');

// GET /api/notifications
async function getNotifications(req, res, next) {
  try {
    const userId = req.user.id;

    const { rows } = await pool.query(
      `SELECT id, type, title, message, link, is_read, created_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 40;`,
      [userId]
    );

    const unreadCountRes = await pool.query(
      'SELECT COUNT(*)::int as count FROM notifications WHERE user_id = $1 AND is_read = false;',
      [userId]
    );

    return res.status(200).json({
      success: true,
      notifications: rows,
      unreadCount: unreadCountRes.rows[0].count,
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/notifications/:id/read
async function markAsRead(req, res, next) {
  try {
    const notificationId = parseInt(req.params.id, 10);
    const userId = req.user.id;

    await pool.query(
      'UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2;',
      [notificationId, userId]
    );

    const unreadCountRes = await pool.query(
      'SELECT COUNT(*)::int as count FROM notifications WHERE user_id = $1 AND is_read = false;',
      [userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Notification marked as read.',
      unreadCount: unreadCountRes.rows[0].count,
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/notifications/read-all
async function markAllAsRead(req, res, next) {
  try {
    const userId = req.user.id;

    await pool.query(
      'UPDATE notifications SET is_read = true WHERE user_id = $1;',
      [userId]
    );

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
      unreadCount: 0,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
};
