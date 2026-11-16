const express = require('express');
const {
  applyToProject,
  getMyApplications,
  getProjectApplications,
  updateApplicationStatus,
} = require('../controllers/application.controller');
const authenticate = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/projects/:projectId/apply', authenticate, applyToProject);
router.get('/my-applications', authenticate, getMyApplications);
router.get('/projects/:projectId', authenticate, getProjectApplications);
router.patch('/:id/status', authenticate, updateApplicationStatus);

module.exports = router;
