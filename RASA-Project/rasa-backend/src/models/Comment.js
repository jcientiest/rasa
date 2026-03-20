const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    author:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content:    { type: String, required: true, maxlength: 1000 },
    refType:    { type: String, enum: ['Recipe', 'Post'], required: true },
    refId:      { type: mongoose.Schema.Types.ObjectId, required: true },
    parentComment: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', default: null },
    likes:      [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isEdited:   { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

commentSchema.virtual('likeCount').get(function () { return this.likes.length; });
commentSchema.index({ refType: 1, refId: 1, createdAt: -1 });

module.exports = mongoose.model('Comment', commentSchema);
