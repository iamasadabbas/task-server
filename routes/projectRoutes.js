const express = require('express');
const {
  createProject,
  getProjects,
  getProject,
  updateProject,
  deleteProject,
  getProjectTasks,
} = require('../controllers/projectController');
const { protect, isModeratorOrAdmin } = require('../middleware/auth');
const { validateProject } = require('../middleware/validator');

const router = express.Router();

// All routes require authentication
router.use(protect);

router
  .route('/')
  .get(getProjects)
  .post(isModeratorOrAdmin, validateProject, createProject);

router
  .route('/:id')
  .get(getProject)
  .put(isModeratorOrAdmin, updateProject)
  .delete(isModeratorOrAdmin, deleteProject);

router.get('/:id/tasks', getProjectTasks);

module.exports = router;

