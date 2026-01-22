const express = require('express');
const {
  getOverview,
  getProjectAnalytics,
  getUserAnalytics,
  getModeratorAnalytics,
  getTicketAnalytics,
} = require('../controllers/analyticsController');
const { protect, isAdmin, isModeratorOrAdmin } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(protect);

router.get('/overview', isAdmin, getOverview);
router.get('/projects/:id', isModeratorOrAdmin, getProjectAnalytics);
router.get('/users/:id', getUserAnalytics);
router.get('/moderator/:id', isAdmin, getModeratorAnalytics);
router.get('/tickets', isModeratorOrAdmin, getTicketAnalytics);

module.exports = router;

