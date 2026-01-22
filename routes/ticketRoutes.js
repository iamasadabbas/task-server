const express = require('express');
const {
  createTicket,
  getTickets,
  getTicket,
  verifyTicket,
  rejectTicket,
  getTicketsByUser,
  getTicketsByTask,
} = require('../controllers/ticketController');
const { protect, isModeratorOrAdmin } = require('../middleware/auth');
const { validateTicket } = require('../middleware/validator');

const router = express.Router();

// All routes require authentication
router.use(protect);

router
  .route('/')
  .get(getTickets)
  .post(validateTicket, createTicket);

router
  .route('/:id')
  .get(getTicket);

router.patch('/:id/verify', isModeratorOrAdmin, verifyTicket);
router.patch('/:id/reject', isModeratorOrAdmin, rejectTicket);

router.get('/user/:userId', getTicketsByUser);
router.get('/task/:taskId', getTicketsByTask);

module.exports = router;

