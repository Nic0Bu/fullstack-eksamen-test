const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true, maxlength: 500 },
    targetType: { type: String, enum: ['Match', 'Tournament'], required: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    // Soft delete — admins delete comments, we keep them in DB for audit
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Comment', commentSchema);
