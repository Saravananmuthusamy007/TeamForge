const express = require('express');
const {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  getMyProjects,
} = require('../controllers/project.controller');
const { getCandidateMatches } = require('../controllers/candidate.controller');
const authenticate = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { createProjectSchema, updateProjectSchema } = require('../validators/project.validator');

const router = express.Router();

router.get('/', getProjects);
router.get('/user/my-projects', authenticate, getMyProjects);
router.get('/:id', (req, res, next) => {
  // Optional auth: parse token if provided, but allow public browsing
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authenticate(req, res, next);
  }
  next();
}, getProjectById);
router.get('/:projectId/matches', authenticate, getCandidateMatches);
router.post('/', authenticate, validate(createProjectSchema), createProject);
router.put('/:id', authenticate, validate(updateProjectSchema), updateProject);
router.delete('/:id', authenticate, deleteProject);

module.exports = router;
