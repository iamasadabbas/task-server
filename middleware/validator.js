const { body, validationResult } = require('express-validator');

/**
 * Middleware to check validation results
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      errors: errors.array(),
    });
  }
  next();
};

/**
 * Validation rules for user registration
 */
const validateRegister = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  validate,
];

/**
 * Validation rules for user login
 */
const validateLogin = [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
];

/**
 * Validation rules for project creation
 */
const validateProject = [
  body('title').trim().notEmpty().withMessage('Project title is required'),
  validate,
];

/**
 * Validation rules for task creation
 */
const validateTask = [
  body('title').trim().notEmpty().withMessage('Task title is required'),
  body('projectId')
    .custom((value) => {
      if (!value || value.trim() === '') {
        throw new Error('Project ID is required');
      }
      // Check if it's a valid MongoDB ObjectId format
      const mongoIdRegex = /^[0-9a-fA-F]{24}$/;
      if (!mongoIdRegex.test(value)) {
        throw new Error('Valid project ID is required');
      }
      return true;
    }),
  body('assignedTo')
    .custom((value) => {
      if (!value || value.trim() === '') {
        throw new Error('Assigned user ID is required');
      }
      // Check if it's a valid MongoDB ObjectId format
      const mongoIdRegex = /^[0-9a-fA-F]{24}$/;
      if (!mongoIdRegex.test(value)) {
        throw new Error('Valid user ID is required');
      }
      return true;
    }),
  body('status')
    .optional()
    .isIn(['open', 'in-progress', 'resolved'])
    .withMessage('Status must be open, in-progress, or resolved'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority must be low, medium, or high'),
  validate,
];

/**
 * Validation rules for ticket creation
 */
const validateTicket = [
  body('taskId').isMongoId().withMessage('Valid task ID is required'),
  body('resolutionNotes').trim().notEmpty().withMessage('Resolution notes are required'),
  validate,
];

module.exports = {
  validate,
  validateRegister,
  validateLogin,
  validateProject,
  validateTask,
  validateTicket,
};

