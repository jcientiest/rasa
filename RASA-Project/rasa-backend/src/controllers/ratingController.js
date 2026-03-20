const mongoose = require('mongoose');
const Rating  = require('../models/Rating');
const Recipe  = require('../models/Recipe');
const { asyncHandler } = require('../middleware/error');

// POST /api/recipes/:id/ratings  — add or update
exports.upsertRating = asyncHandler(async (req, res) => {
  const { overall, taste, difficulty, costAccuracy, review } = req.body;
  const images = req.files ? req.files.map(f => f.path) : [];

  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) return res.status(404).json({ success: false, message: 'Recipe not found.' });

  const existing = await Rating.findOne({ user: req.user.id, recipe: req.params.id });

  let rating;
  if (existing) {
    Object.assign(existing, { overall, taste, difficulty, costAccuracy, review, isEdited: true });
    if (images.length) existing.images = images;
    rating = await existing.save();
  } else {
    rating = await Rating.create({
      user: req.user.id, recipe: req.params.id,
      overall, taste, difficulty, costAccuracy, review, images,
    });
  }

  await rating.populate('user', 'name username avatar');
  res.status(200).json({ success: true, data: rating });
});

// GET /api/recipes/:id/ratings  — list with distribution
exports.getRecipeRatings = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const [ratings, total, distribution] = await Promise.all([
    Rating.find({ recipe: req.params.id })
      .populate('user', 'name username avatar')
      .sort('-createdAt')
      .skip(skip)
      .limit(Number(limit)),

    Rating.countDocuments({ recipe: req.params.id }),

    // Rating distribution 1–5
    Rating.aggregate([
      { $match: { recipe: new mongoose.Types.ObjectId(req.params.id) } },
      { $group: { _id: '$overall', count: { $sum: 1 } } },
      { $sort: { _id: -1 } },
    ]),
  ]);

  // Build distribution map { 5: N, 4: N, ... }
  const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  distribution.forEach(d => { dist[d._id] = d.count; });

  // Sub-rating averages
  const subAvgs = await Rating.aggregate([
    { $match: { recipe: new mongoose.Types.ObjectId(req.params.id), taste: { $ne: null } } },
    { $group: {
      _id: null,
      avgTaste:       { $avg: '$taste' },
      avgDifficulty:  { $avg: '$difficulty' },
      avgCostAccuracy:{ $avg: '$costAccuracy' },
    }},
  ]);

  const recipe = await Recipe.findById(req.params.id).select('ratingsAvg ratingsCount');

  res.status(200).json({
    success: true,
    total,
    page: Number(page),
    summary: {
      avg:          recipe.ratingsAvg,
      count:        recipe.ratingsCount,
      distribution: dist,
      subRatings:   subAvgs[0] || { avgTaste: 0, avgDifficulty: 0, avgCostAccuracy: 0 },
    },
    data: ratings,
  });
});

// DELETE /api/recipes/:id/ratings  — remove own rating
exports.deleteRating = asyncHandler(async (req, res) => {
  const rating = await Rating.findOne({ user: req.user.id, recipe: req.params.id });
  if (!rating) return res.status(404).json({ success: false, message: 'Rating not found.' });
  await rating.deleteOne();
  res.status(200).json({ success: true, message: 'Rating removed.' });
});

// GET /api/recipes/:id/ratings/mine  — get own rating
exports.getMyRating = asyncHandler(async (req, res) => {
  const rating = await Rating.findOne({ user: req.user.id, recipe: req.params.id });
  res.status(200).json({ success: true, data: rating || null });
});

