const express = require('express');
const {
  getProfile,
  updateProfile,
  getUserById,
  getMyActivityStreaks,
  getUserActivityStreaks,
} = require('../controllers/user.controller');
const authenticate = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, updateProfile);
router.get('/profile/activity-streaks', authenticate, getMyActivityStreaks);

router.get('/:id', authenticate, getUserById);
router.get('/:id/activity-streaks', authenticate, getUserActivityStreaks);

module.exports = router;
