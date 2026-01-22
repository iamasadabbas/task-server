const Project = require('../models/Project');
const Task = require('../models/Task');
const Ticket = require('../models/Ticket');
const User = require('../models/User');

/**
 * @desc    Get system-wide analytics (Admin only)
 * @route   GET /api/analytics/overview
 * @access  Private/Admin
 */
exports.getOverview = async (req, res, next) => {
  try {
    // Total projects (active vs completed)
    const totalProjects = await Project.countDocuments();
    const activeProjects = await Project.countDocuments({ status: 'active' });
    const completedProjects = await Project.countDocuments({ status: 'completed' });

    // Total tasks distribution
    const totalTasks = await Task.countDocuments();
    const openTasks = await Task.countDocuments({ status: 'open' });
    const inProgressTasks = await Task.countDocuments({ status: 'in-progress' });
    const resolvedTasks = await Task.countDocuments({ status: 'resolved' });

    // Total users by role
    const totalUsers = await User.countDocuments();
    const adminUsers = await User.countDocuments({ role: 'admin' });
    const moderatorUsers = await User.countDocuments({ role: 'moderator' });
    const regularUsers = await User.countDocuments({ role: 'user' });

    res.status(200).json({
      success: true,
      data: {
        projects: {
          total: totalProjects,
          active: activeProjects,
          completed: completedProjects,
        },
        tasks: {
          total: totalTasks,
          open: openTasks,
          inProgress: inProgressTasks,
          resolved: resolvedTasks,
        },
        users: {
          total: totalUsers,
          admin: adminUsers,
          moderator: moderatorUsers,
          user: regularUsers,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get project-specific analytics
 * @route   GET /api/analytics/projects/:id
 * @access  Private/Moderator/Admin
 */
exports.getProjectAnalytics = async (req, res, next) => {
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
        error: 'Not authorized to view analytics for this project',
      });
    }

    // Project status
    const projectStatus = project.status;

    // Task distribution
    const totalTasks = await Task.countDocuments({ projectId: req.params.id });
    const openTasks = await Task.countDocuments({ projectId: req.params.id, status: 'open' });
    const inProgressTasks = await Task.countDocuments({
      projectId: req.params.id,
      status: 'in-progress',
    });
    const resolvedTasks = await Task.countDocuments({
      projectId: req.params.id,
      status: 'resolved',
    });

    // Team progress - get all users assigned to tasks in this project
    const tasks = await Task.find({ projectId: req.params.id }).populate('assignedTo', 'name email');
    const teamMembers = [...new Set(tasks.map((task) => task.assignedTo?._id?.toString()).filter(Boolean))];

    const teamProgress = await Promise.all(
      teamMembers.map(async (userId) => {
        const userTasks = await Task.countDocuments({
          projectId: req.params.id,
          assignedTo: userId,
        });
        const userResolved = await Task.countDocuments({
          projectId: req.params.id,
          assignedTo: userId,
          status: 'resolved',
        });
        const user = await User.findById(userId).select('name email');
        return {
          userId,
          name: user?.name,
          email: user?.email,
          tasksAssigned: userTasks,
          tasksResolved: userResolved,
          completionRate: userTasks > 0 ? ((userResolved / userTasks) * 100).toFixed(2) : 0,
        };
      })
    );

    res.status(200).json({
      success: true,
      data: {
        project: {
          id: project._id,
          title: project.title,
          status: projectStatus,
        },
        tasks: {
          total: totalTasks,
          open: openTasks,
          inProgress: inProgressTasks,
          resolved: resolvedTasks,
          completionRate: totalTasks > 0 ? ((resolvedTasks / totalTasks) * 100).toFixed(2) : 0,
        },
        teamProgress,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user performance analytics
 * @route   GET /api/analytics/users/:id
 * @access  Private
 */
exports.getUserAnalytics = async (req, res, next) => {
  try {
    // Check authorization
    if (req.user.role === 'user' && req.params.id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to view other users analytics',
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    // Tasks assigned
    const tasksAssigned = await Task.countDocuments({ assignedTo: req.params.id });

    // Tasks resolved
    const tasksResolved = await Task.countDocuments({
      assignedTo: req.params.id,
      status: 'resolved',
    });

    // Tickets resolved
    const ticketsResolved = await Ticket.countDocuments({ resolvedBy: req.params.id });

    // Tickets verified
    const ticketsVerified = await Ticket.countDocuments({
      resolvedBy: req.params.id,
      verificationStatus: 'verified',
    });

    // Resolution rate
    const resolutionRate = tasksAssigned > 0 ? ((tasksResolved / tasksAssigned) * 100).toFixed(2) : 0;

    // Verification rate
    const verificationRate =
      ticketsResolved > 0 ? ((ticketsVerified / ticketsResolved) * 100).toFixed(2) : 0;

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        tasks: {
          assigned: tasksAssigned,
          resolved: tasksResolved,
          resolutionRate: `${resolutionRate}%`,
        },
        tickets: {
          resolved: ticketsResolved,
          verified: ticketsVerified,
          verificationRate: `${verificationRate}%`,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get moderator performance (Admin only)
 * @route   GET /api/analytics/moderator/:id
 * @access  Private/Admin
 */
exports.getModeratorAnalytics = async (req, res, next) => {
  try {
    const moderator = await User.findById(req.params.id);
    if (!moderator) {
      return res.status(404).json({
        success: false,
        error: 'Moderator not found',
      });
    }

    if (moderator.role !== 'moderator') {
      return res.status(400).json({
        success: false,
        error: 'User is not a moderator',
      });
    }

    // Projects managed
    const projectsManaged = await Project.countDocuments({ createdBy: req.params.id });
    const activeProjects = await Project.countDocuments({
      createdBy: req.params.id,
      status: 'active',
    });
    const completedProjects = await Project.countDocuments({
      createdBy: req.params.id,
      status: 'completed',
    });

    // Get all projects created by moderator
    const projects = await Project.find({ createdBy: req.params.id }).distinct('_id');

    // Tasks assigned in moderator's projects
    const tasksAssigned = await Task.countDocuments({ projectId: { $in: projects } });
    const tasksResolved = await Task.countDocuments({
      projectId: { $in: projects },
      status: 'resolved',
    });

    // Team progress - get all unique users in moderator's projects
    const tasks = await Task.find({ projectId: { $in: projects } }).distinct('assignedTo');
    const teamSize = tasks.length;

    // Completion rate
    const completionRate =
      projectsManaged > 0 ? ((completedProjects / projectsManaged) * 100).toFixed(2) : 0;
    const taskCompletionRate = tasksAssigned > 0 ? ((tasksResolved / tasksAssigned) * 100).toFixed(2) : 0;

    res.status(200).json({
      success: true,
      data: {
        moderator: {
          id: moderator._id,
          name: moderator.name,
          email: moderator.email,
        },
        projects: {
          total: projectsManaged,
          active: activeProjects,
          completed: completedProjects,
          completionRate: `${completionRate}%`,
        },
        tasks: {
          assigned: tasksAssigned,
          resolved: tasksResolved,
          completionRate: `${taskCompletionRate}%`,
        },
        team: {
          size: teamSize,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get ticket resolution statistics
 * @route   GET /api/analytics/tickets
 * @access  Private/Moderator/Admin
 */
exports.getTicketAnalytics = async (req, res, next) => {
  try {
    // Tickets resolved per user
    const ticketsByUser = await Ticket.aggregate([
      {
        $group: {
          _id: '$resolvedBy',
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      {
        $unwind: '$user',
      },
      {
        $project: {
          userId: '$_id',
          userName: '$user.name',
          userEmail: '$user.email',
          ticketsResolved: '$count',
        },
      },
      {
        $sort: { ticketsResolved: -1 },
      },
    ]);

    // Verification status distribution
    const totalTickets = await Ticket.countDocuments();
    const pendingTickets = await Ticket.countDocuments({ verificationStatus: 'pending' });
    const verifiedTickets = await Ticket.countDocuments({ verificationStatus: 'verified' });
    const rejectedTickets = await Ticket.countDocuments({ verificationStatus: 'rejected' });

    // Average resolution time (time between task creation and ticket creation)
    const ticketsWithTime = await Ticket.aggregate([
      {
        $lookup: {
          from: 'tasks',
          localField: 'taskId',
          foreignField: '_id',
          as: 'task',
        },
      },
      {
        $unwind: '$task',
      },
      {
        $project: {
          resolutionTime: {
            $subtract: ['$resolvedAt', '$task.createdAt'],
          },
        },
      },
      {
        $group: {
          _id: null,
          avgResolutionTime: { $avg: '$resolutionTime' },
        },
      },
    ]);

    const avgResolutionTimeMs = ticketsWithTime[0]?.avgResolutionTime || 0;
    const avgResolutionTimeHours = (avgResolutionTimeMs / (1000 * 60 * 60)).toFixed(2);
    const avgResolutionTimeDays = (avgResolutionTimeMs / (1000 * 60 * 60 * 24)).toFixed(2);

    res.status(200).json({
      success: true,
      data: {
        ticketsResolvedPerUser: ticketsByUser,
        verificationStatus: {
          total: totalTickets,
          pending: pendingTickets,
          verified: verifiedTickets,
          rejected: rejectedTickets,
        },
        averageResolutionTime: {
          hours: avgResolutionTimeHours,
          days: avgResolutionTimeDays,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

