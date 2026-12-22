const Task = require('../models/Task');
const Project = require('../models/Project');
const pick = require('../utils/pick');

const EDITABLE_FIELDS = [
  'title',
  'description',
  'projectId',
  'assignedTo',
  'status',
  'priority',
  'dueDate',
];

/**
 * Admins manage every task. Moderators only manage tasks in their own projects.
 */
const canManageTask = async (user, task) => {
  if (user.role === 'admin') return true;
  if (user.role !== 'moderator') return false;
  return Boolean(await Project.exists({ _id: task.projectId, createdBy: user.id }));
};

/**
 * @desc    Create new task
 * @route   POST /api/tasks
 * @access  Private/Moderator/Admin
 */
exports.createTask = async (req, res, next) => {
  try {
    // Verify project exists
    const project = await Project.findById(req.body.projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found',
      });
    }

    // Check authorization
    if (req.user.role === 'moderator' && project.createdBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to create tasks for this project',
      });
    }

    const task = await Task.create(pick(req.body, EDITABLE_FIELDS));

    const populatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name email')
      .populate('projectId', 'title');

    res.status(201).json({
      success: true,
      data: populatedTask,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all tasks
 * @route   GET /api/tasks
 * @access  Private
 */
exports.getTasks = async (req, res, next) => {
  try {
    let query = {};

    // Filter by projectId if provided
    if (req.query.projectId) {
      query.projectId = req.query.projectId;
    }

    // Filter by status if provided
    if (req.query.status) {
      query.status = req.query.status;
    }

    // Filter by assignedTo if provided
    if (req.query.assignedTo) {
      query.assignedTo = req.query.assignedTo;
    }

    // Users can only see their own tasks
    if (req.user.role === 'user') {
      query.assignedTo = req.user.id;
    } else if (req.user.role === 'moderator') {
      // Moderators can see tasks from their projects
      const projects = await Project.find({ createdBy: req.user.id }).distinct('_id');
      query.projectId = req.query.projectId
        ? { $in: projects.filter((id) => id.toString() === req.query.projectId) }
        : { $in: projects };
    }
    // Admins can see all tasks

    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const total = await Task.countDocuments(query);

    const tasks = await Task.find(query)
      .populate('assignedTo', 'name email')
      .populate('projectId', 'title')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(startIndex);

    // Pagination result
    const pagination = {};
    if (endIndex < total) {
      pagination.next = {
        page: page + 1,
        limit,
      };
    }
    if (startIndex > 0) {
      pagination.prev = {
        page: page - 1,
        limit,
      };
    }

    res.status(200).json({
      success: true,
      count: tasks.length,
      pagination,
      total,
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single task by ID
 * @route   GET /api/tasks/:id
 * @access  Private
 */
exports.getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'name email')
      .populate('projectId', 'title');

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'Task not found',
      });
    }

    // Check authorization
    if (req.user.role === 'user' && task.assignedTo._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this task',
      });
    } else if (req.user.role === 'moderator') {
      const project = await Project.findById(task.projectId._id);
      if (project.createdBy.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to access this task',
        });
      }
    }

    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update task
 * @route   PUT /api/tasks/:id
 * @access  Private
 */
exports.updateTask = async (req, res, next) => {
  try {
    let task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'Task not found',
      });
    }

    // Check authorization
    const isAssignedUser = task.assignedTo.toString() === req.user.id;
    const canManage = await canManageTask(req.user, task);

    if (!canManage && !isAssignedUser) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this task',
      });
    }

    // Someone who is only the assignee can change the status and nothing else
    if (!canManage) {
      if (Object.keys(req.body).length > 1 || !req.body.status) {
        return res.status(403).json({
          success: false,
          error: 'Users can only update task status',
        });
      }
    }

    // If updating projectId, verify project exists and authorization
    if (req.body.projectId) {
      const project = await Project.findById(req.body.projectId);
      if (!project) {
        return res.status(404).json({
          success: false,
          error: 'Project not found',
        });
      }
      if (req.user.role === 'moderator' && project.createdBy.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to assign task to this project',
        });
      }
    }

    task = await Task.findByIdAndUpdate(req.params.id, pick(req.body, EDITABLE_FIELDS), {
      new: true,
      runValidators: true,
    })
      .populate('assignedTo', 'name email')
      .populate('projectId', 'title');

    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete task
 * @route   DELETE /api/tasks/:id
 * @access  Private/Moderator/Admin
 */
exports.deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'Task not found',
      });
    }

    // Check authorization
    const project = await Project.findById(task.projectId);
    if (req.user.role === 'moderator' && project.createdBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this task',
      });
    }

    await Task.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Assign task to user
 * @route   PATCH /api/tasks/:id/assign
 * @access  Private/Moderator/Admin
 */
exports.assignTask = async (req, res, next) => {
  try {
    const { assignedTo } = req.body;

    if (!assignedTo) {
      return res.status(400).json({
        success: false,
        error: 'Please provide assignedTo user ID',
      });
    }

    let task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'Task not found',
      });
    }

    // Check authorization
    const project = await Project.findById(task.projectId);
    if (req.user.role === 'moderator' && project.createdBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to assign this task',
      });
    }

    task = await Task.findByIdAndUpdate(
      req.params.id,
      { assignedTo },
      {
        new: true,
        runValidators: true,
      }
    )
      .populate('assignedTo', 'name email')
      .populate('projectId', 'title');

    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update task status
 * @route   PATCH /api/tasks/:id/status
 * @access  Private
 */
exports.updateTaskStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!status || !['open', 'in-progress', 'resolved'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid status (open, in-progress, resolved)',
      });
    }

    let task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'Task not found',
      });
    }

    // Check authorization
    const isAssignedUser = task.assignedTo.toString() === req.user.id;
    const canManage = await canManageTask(req.user, task);

    if (!canManage && !isAssignedUser) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this task status',
      });
    }

    task = await Task.findByIdAndUpdate(
      req.params.id,
      { status },
      {
        new: true,
        runValidators: true,
      }
    )
      .populate('assignedTo', 'name email')
      .populate('projectId', 'title');

    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

