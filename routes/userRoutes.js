const express = require('express');
const {
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  getProfile,
  updateProfile,
} = require('../controllers/userController');
const { protect, isAdmin, isModeratorOrAdmin } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);

router.get('/', isModeratorOrAdmin, getUsers);
router.get('/:id', getUser);
router.put('/:id', updateUser);
router.delete('/:id', isAdmin, deleteUser);

module.exports = router;

