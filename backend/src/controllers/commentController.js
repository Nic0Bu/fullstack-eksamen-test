const Comment = require('../models/Comment');

// GET /api/comments?targetType=Match&targetId=...
const getComments = async (req, res) => {
  try {
    const { targetType, targetId } = req.query;
    if (!targetType || !targetId) return res.status(400).json({ message: 'targetType and targetId required' });

    const comments = await Comment.find({ targetType, targetId, isDeleted: false })
      .populate('authorId', 'username profileImageUrl')
      .sort({ createdAt: -1 });

    res.json(comments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/comments/recent — admin view
const getRecentComments = async (req, res) => {
  try {
    const comments = await Comment.find({ isDeleted: false })
      .populate('authorId', 'username')
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(comments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/comments — add a comment (also broadcast via WS in wsServer.js)
const createComment = async (req, res) => {
  try {
    const { text, targetType, targetId } = req.body;
    const comment = await Comment.create({ authorId: req.user.userId, text, targetType, targetId });
    const populated = await comment.populate('authorId', 'username profileImageUrl');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/comments/:id — admin soft delete
const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findByIdAndUpdate(req.params.id, { isDeleted: true }, { new: true });
    if (!comment) return res.status(404).json({ message: 'Comment not found' });
    res.json({ message: 'Comment deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getComments, getRecentComments, createComment, deleteComment };
