const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema(
  {
    user:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    recipe: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe', required: true },

    // Overall + sub-ratings
    overall:    { type: Number, required: true, min: 1, max: 5 },
    taste:      { type: Number, min: 1, max: 5, default: null },
    difficulty: { type: Number, min: 1, max: 5, default: null }, // 1=easier than stated, 5=harder
    costAccuracy:{ type: Number, min: 1, max: 5, default: null },

    review:   { type: String, maxlength: 1000, default: '' },
    images:   [{ type: String }],
    isEdited: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// One rating per user per recipe
ratingSchema.index({ user: 1, recipe: 1 }, { unique: true });
ratingSchema.index({ recipe: 1, createdAt: -1 });

// ── After save/remove: recalculate recipe's avg rating ──
const recalcRecipeRating = async (recipeId) => {
  const Recipe = require('./Recipe');
  const stats = await mongoose.model('Rating').aggregate([
    { $match: { recipe: new mongoose.Types.ObjectId(recipeId) } },
    { $group: { _id: '$recipe', avg: { $avg: '$overall' }, count: { $sum: 1 } } },
  ]);
  const avg   = stats.length ? Math.round(stats[0].avg * 10) / 10 : 0;
  const count = stats.length ? stats[0].count : 0;
  await Recipe.findByIdAndUpdate(recipeId, { ratingsAvg: avg, ratingsCount: count });
};

ratingSchema.post('save',   function ()      { recalcRecipeRating(this.recipe); });
ratingSchema.post('deleteOne', { document: true }, function () { recalcRecipeRating(this.recipe); });

module.exports = mongoose.model('Rating', ratingSchema);
