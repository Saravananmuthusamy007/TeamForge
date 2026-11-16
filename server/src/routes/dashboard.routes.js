const express = require('express');
const { getStudentDashboardStats } = require('../controllers/dashboard.controller');
const authenticate = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/stats', authenticate, getStudentDashboardStats);

module.exports = router;
