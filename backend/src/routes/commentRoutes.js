const express = require('express');
const router = express.Router();
const { verifyToken, requireAdmin } = require('../middleware/auth');
const { getComments, getRecentComments, createComment, deleteComment } = require('../controllers/commentController');

router.get('/', getComments);
router.get('/recent', verifyToken, requireAdmin, getRecentComments);
router.post('/', verifyToken, createComment);
router.delete('/:id', verifyToken, requireAdmin, deleteComment);

module.exports = router;
