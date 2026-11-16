const express = require('express');
const { getAllSkills, getUserSkills, addUserSkill, removeUserSkill } = require('../controllers/skill.controller');
const authenticate = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/', getAllSkills);
router.get('/user', authenticate, getUserSkills);
router.post('/user', authenticate, addUserSkill);
router.delete('/user/:skillId', authenticate, removeUserSkill);

module.exports = router;
