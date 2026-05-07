const express = require('express');
const router = express.Router();
const { verifyToken, requireAdmin, optionalAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');
const {
  getAllUsers, getLeaderboard, getActivity,
  getUserById, updateUser, uploadAvatar,
  banUser, makeAdmin,
} = require('../controllers/userController');

router.get('/', verifyToken, requireAdmin, getAllUsers);
router.get('/leaderboard', getLeaderboard);
router.get('/activity', getActivity);

router.get('/:id', optionalAuth, getUserById);
router.patch('/:id', verifyToken, updateUser);
router.post('/:id/avatar', verifyToken, upload.single('avatar'), uploadAvatar);
router.patch('/:id/ban', verifyToken, requireAdmin, banUser);
router.patch('/:id/make-admin', verifyToken, requireAdmin, makeAdmin);

module.exports = router;
