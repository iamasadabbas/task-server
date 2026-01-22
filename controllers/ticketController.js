const Ticket = require('../models/Ticket');
const Task = require('../models/Task');

/**
 * @desc    Create ticket (resolve task)
 * @route   POST /api/tickets
 * @access  Private/User
 */
exports.createTicket = async (req, res, next) => {
  try {
    const { taskId, resolutionNotes } = req.body;

    if (!taskId || !resolutionNotes) {
      return res.status(400).json({
        success: false,
        error: 'Please provide taskId and resolutionNotes',
      });
    }

    // Verify task exists and is assigned to user
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'Task not found',
      });
    }

    // Check if task is assigned to the user
    if (task.assignedTo.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to resolve this task',
      });
    }

    // Check if task is already resolved
    if (task.status === 'resolved') {
      return res.status(400).json({
        success: false,
        error: 'Task is already resolved',
      });
    }

    // Create ticket
    const ticket = await Ticket.create({
      taskId,
      resolvedBy: req.user.id,
      resolutionNotes,
    });

    // Update task status to resolved
    await Task.findByIdAndUpdate(taskId, { status: 'resolved' });

    const populatedTicket = await Ticket.findById(ticket._id)
      .populate('taskId', 'title description')
      .populate('resolvedBy', 'name email');

    res.status(201).json({
      success: true,
      data: populatedTicket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all tickets
 * @route   GET /api/tickets
 * @access  Private
 */
exports.getTickets = async (req, res, next) => {
  try {
    let query = {};

    // Filter by verificationStatus if provided
    if (req.query.verificationStatus) {
      query.verificationStatus = req.query.verificationStatus;
    }

    // Users can only see their own tickets
    if (req.user.role === 'user') {
      query.resolvedBy = req.user.id;
    }
    // Moderators and Admins can see all tickets

    const tickets = await Ticket.find(query)
      .populate('taskId', 'title description')
      .populate('resolvedBy', 'name email')
      .populate('verifiedBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: tickets.length,
      data: tickets,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single ticket by ID
 * @route   GET /api/tickets/:id
 * @access  Private
 */
exports.getTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('taskId', 'title description')
      .populate('resolvedBy', 'name email')
      .populate('verifiedBy', 'name email');

    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: 'Ticket not found',
      });
    }

    // Check authorization
    if (req.user.role === 'user' && ticket.resolvedBy._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this ticket',
      });
    }

    res.status(200).json({
      success: true,
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify ticket
 * @route   PATCH /api/tickets/:id/verify
 * @access  Private/Moderator/Admin
 */
exports.verifyTicket = async (req, res, next) => {
  try {
    let ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: 'Ticket not found',
      });
    }

    if (ticket.verificationStatus !== 'pending') {
      return res.status(400).json({
        success: false,
        error: 'Ticket is already verified or rejected',
      });
    }

    ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      {
        verificationStatus: 'verified',
        verifiedBy: req.user.id,
        verifiedAt: Date.now(),
      },
      {
        new: true,
        runValidators: true,
      }
    )
      .populate('taskId', 'title description')
      .populate('resolvedBy', 'name email')
      .populate('verifiedBy', 'name email');

    res.status(200).json({
      success: true,
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject ticket
 * @route   PATCH /api/tickets/:id/reject
 * @access  Private/Moderator/Admin
 */
exports.rejectTicket = async (req, res, next) => {
  try {
    let ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: 'Ticket not found',
      });
    }

    if (ticket.verificationStatus !== 'pending') {
      return res.status(400).json({
        success: false,
        error: 'Ticket is already verified or rejected',
      });
    }

    // Reject ticket
    ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      {
        verificationStatus: 'rejected',
        verifiedBy: req.user.id,
        verifiedAt: Date.now(),
      },
      {
        new: true,
        runValidators: true,
      }
    )
      .populate('taskId', 'title description')
      .populate('resolvedBy', 'name email')
      .populate('verifiedBy', 'name email');

    // Update task status back to in-progress
    await Task.findByIdAndUpdate(ticket.taskId, { status: 'in-progress' });

    res.status(200).json({
      success: true,
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get tickets by user
 * @route   GET /api/tickets/user/:userId
 * @access  Private
 */
exports.getTicketsByUser = async (req, res, next) => {
  try {
    // Check authorization
    if (req.user.role === 'user' && req.params.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to view other users tickets',
      });
    }

    const tickets = await Ticket.find({ resolvedBy: req.params.userId })
      .populate('taskId', 'title description')
      .populate('resolvedBy', 'name email')
      .populate('verifiedBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: tickets.length,
      data: tickets,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get tickets for a task
 * @route   GET /api/tickets/task/:taskId
 * @access  Private
 */
exports.getTicketsByTask = async (req, res, next) => {
  try {
    // Verify task exists
    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'Task not found',
      });
    }

    // Check authorization
    if (req.user.role === 'user' && task.assignedTo.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to view tickets for this task',
      });
    }

    const tickets = await Ticket.find({ taskId: req.params.taskId })
      .populate('taskId', 'title description')
      .populate('resolvedBy', 'name email')
      .populate('verifiedBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: tickets.length,
      data: tickets,
    });
  } catch (error) {
    next(error);
  }
};

