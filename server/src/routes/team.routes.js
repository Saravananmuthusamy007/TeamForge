const express = require('express');
const { getProjectMembers, removeProjectMember } = require('../controllers/team.controller');
const authenticate = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/projects/:projectId/members', authenticate, getProjectMembers);
router.delete('/projects/:projectId/members/:userId', authenticate, removeProjectMember);

module.exports = router;
