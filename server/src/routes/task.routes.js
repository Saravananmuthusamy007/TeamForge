const express = require('express');
const {
  getProjectTasks,
  createTask,
  updateTask,
  deleteTask,
} = require('../controllers/task.controller');
const authenticate = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { createTaskSchema, updateTaskSchema } = require('../validators/task.validator');

const router = express.Router();

router.get('/projects/:projectId', authenticate, getProjectTasks);
router.post('/', authenticate, validate(createTaskSchema), createTask);
router.put('/:id', authenticate, validate(updateTaskSchema), updateTask);
router.delete('/:id', authenticate, deleteTask);

module.exports = router;
