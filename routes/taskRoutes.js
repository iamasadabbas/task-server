const express = require('express');
const {
  createTask,
  getTasks,
  getTask,
  updateTask,
  deleteTask,
  assignTask,
  updateTaskStatus,
} = require('../controllers/taskController');
const { protect, isModeratorOrAdmin } = require('../middleware/auth');
const { validateTask } = require('../middleware/validator');

const router = express.Router();

// All routes require authentication
router.use(protect);

router
  .route('/')
  .get(getTasks)
  .post(isModeratorOrAdmin, validateTask, createTask);

router
  .route('/:id')
  .get(getTask)
  .put(updateTask)
  .delete(isModeratorOrAdmin, deleteTask);

router.patch('/:id/assign', isModeratorOrAdmin, assignTask);
router.patch('/:id/status', updateTaskStatus);

module.exports = router;

