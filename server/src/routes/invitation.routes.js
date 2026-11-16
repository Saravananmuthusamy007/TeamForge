const express = require('express');
const {
  sendInvitation,
  getReceivedInvitations,
  getSentInvitations,
  updateInvitationStatus,
} = require('../controllers/invitation.controller');
const authenticate = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/', authenticate, sendInvitation);
router.get('/received', authenticate, getReceivedInvitations);
router.get('/sent', authenticate, getSentInvitations);
router.patch('/:id/status', authenticate, updateInvitationStatus);

module.exports = router;
