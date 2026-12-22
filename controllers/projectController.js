const Project = require('../models/Project');
const Task = require('../models/Task');
const pick = require('../utils/pick');

const EDITABLE_FIELDS = ['title', 'description', 'status'];

/**
 * @desc    Create new project
 * @route   POST /api/projects
 * @access  Private/Moderator/Admin
 */
exports.createProject = async (req, res, next) => {
  try {
    const project = await Project.create({
      ...pick(req.body, EDITABLE_FIELDS),
      createdBy: req.user.id,
    });

    res.status(201).json({
      success: true,
      data: project,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all projects
 * @route   GET /api/projects
 * @access  Private
 */
exports.getProjects = async (req, res, next) => {
  try {
    let query = {};

    // Filter by status if provided
    if (req.query.status) {
      query.status = req.query.status;
    }

    // Filter by createdBy if user is not admin/moderator
    if (req.user.role === 'user') {
      // Users can only see projects where they have tasks
      const userTasks = await Task.find({ assignedTo: req.user.id }).distinct('projectId');
      query._id = { $in: userTasks };
    } else if (req.user.role === 'moderator') {
      // Moderators can see their own projects
      query.createdBy = req.user.id;
    }
    // Admins can see all projects

    const projects = await Project.find(query)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: projects.length,
      data: projects,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single project by ID
 * @route   GET /api/projects/:id
 * @access  Private
 */
exports.getProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).populate('createdBy', 'name email');

    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found',
      });
    }

    // Check access: user can only see projects where they have tasks
    if (req.user.role === 'user') {
      const hasTask = await Task.findOne({
        projectId: project._id,
        assignedTo: req.user.id,
      });
      if (!hasTask) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to access this project',
        });
      }
    } else if (req.user.role === 'moderator' && project.createdBy._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this project',
      });
    }

    res.status(200).json({
      success: true,
      data: project,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update project
 * @route   PUT /api/projects/:id
 * @access  Private/Moderator/Admin
 */
exports.updateProject = async (req, res, next) => {
  try {
    let project = await Project.findById(req.params.id);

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
        error: 'Not authorized to update this project',
      });
    }

    project = await Project.findByIdAndUpdate(req.params.id, pick(req.body, EDITABLE_FIELDS), {
      new: true,
      runValidators: true,
    }).populate('createdBy', 'name email');

    res.status(200).json({
      success: true,
      data: project,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete project
 * @route   DELETE /api/projects/:id
 * @access  Private/Moderator/Admin
 */
exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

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
        error: 'Not authorized to delete this project',
      });
    }

    // Delete associated tasks
    await Task.deleteMany({ projectId: project._id });

    await Project.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all tasks for a project
 * @route   GET /api/projects/:id/tasks
 * @access  Private
 */
exports.getProjectTasks = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found',
      });
    }

    // Check access
    if (req.user.role === 'user') {
      const hasTask = await Task.findOne({
        projectId: project._id,
        assignedTo: req.user.id,
      });
      if (!hasTask) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to access this project',
        });
      }
    } else if (req.user.role === 'moderator' && project.createdBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this project',
      });
    }

    let query = { projectId: req.params.id };

    // Filter by status if provided
    if (req.query.status) {
      query.status = req.query.status;
    }

    // Filter by assignedTo if user is not admin/moderator
    if (req.user.role === 'user') {
      query.assignedTo = req.user.id;
    }

    const tasks = await Task.find(query)
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
};

