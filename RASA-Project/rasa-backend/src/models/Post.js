const mongoose = require('mongoose');

const postSchema = new mongoose.Schema(
  {
    author:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type:     { type: String, enum: ['post','short','story'], default: 'post' },

    caption:  { type: String, maxlength: 2000, default: '' },
    images:   [{ type: String }],
    videoUrl: { type: String, default: '' },

    // Optional recipe link
    linkedRecipe: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe', default: null },
    tags:         [{ type: String }],

    // Social
    likes:    [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    comments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Comment' }],

    // Story expiry (24h)
    expiresAt:  { type: Date, default: null },
    isArchived: { type: Boolean, default: false },
    viewCount:  { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

postSchema.virtual('likeCount').get(function () { return this.likes.length; });
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ createdAt: -1 });

// Auto-set story expiry
postSchema.pre('save', function (next) {
  if (this.type === 'story' && !this.expiresAt) {
    this.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  }
  next();
});

module.exports = mongoose.model('Post', postSchema);
