const express = require('express');
const {
  getAdminStats,
  getAllUsers,
  getAllProjects,
  updateUserRole,
} = require('../controllers/admin.controller');
const authenticate = require('../middleware/auth.middleware');
const requireRole = require('../middleware/role.middleware');

const router = express.Router();

// Guard all admin routes with authentication AND requireRole('admin')
router.use(authenticate, requireRole('admin'));

router.get('/stats', getAdminStats);
router.get('/users', getAllUsers);
router.get('/projects', getAllProjects);
router.patch('/users/:id/role', updateUserRole);

module.exports = router;
