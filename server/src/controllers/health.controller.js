const { pool } = require('../config/db');

async function getHealth(req, res, next) {
  try {
    let dbStatus = 'disconnected';
    let dbTime = null;

    try {
      const dbRes = await pool.query('SELECT NOW() as now;');
      dbStatus = 'connected';
      dbTime = dbRes.rows[0].now;
    } catch (dbErr) {
      dbStatus = `error: ${dbErr.message}`;
    }

    return res.status(200).json({
      success: true,
      service: 'TeamForge API',
      status: 'healthy',
      database: {
        status: dbStatus,
        timestamp: dbTime,
      },
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getHealth,
};
