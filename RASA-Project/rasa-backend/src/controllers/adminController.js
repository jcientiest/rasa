const User     = require('../models/User');
const Recipe   = require('../models/Recipe');
const Post     = require('../models/Post');
const Rating   = require('../models/Rating');
const PantryItem = require('../models/PantryItem');
const { asyncHandler } = require('../middleware/error');

// GET /api/admin/stats  — dashboard overview numbers
exports.getStats = asyncHandler(async (req, res) => {
  const [totalUsers, totalRecipes, totalPosts, totalRatings, verifiedChefs, pendingChefs] = await Promise.all([
    User.countDocuments({ isActive: true }),
    Recipe.countDocuments({ isPublished: true }),
    Post.countDocuments({ isArchived: false }),
    Rating.countDocuments(),
    User.countDocuments({ isVerifiedChef: true }),
    User.countDocuments({ chefVerifyStatus: 'pending' }),
  ]);

  // New users last 30 days
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const newUsers = await User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });

  res.status(200).json({
    success: true,
    data: { totalUsers, totalRecipes, totalPosts, totalRatings, verifiedChefs, pendingChefs, newUsers },
  });
});

// GET /api/admin/analytics/users  — user growth over time
exports.getUserGrowth = asyncHandler(async (req, res) => {
  const { period = '30' } = req.query;
  const days = Number(period);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const growth = await User.aggregate([
    { $match: { createdAt: { $gte: since } } },
    { $group: {
      _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
      count: { $sum: 1 },
    }},
    { $sort: { _id: 1 } },
  ]);

  res.status(200).json({ success: true, data: growth });
});

// GET /api/admin/analytics/recipes  — top recipes by views, ratings
exports.getRecipeAnalytics = asyncHandler(async (req, res) => {
  const [topViewed, topRated, byCuisine, byDiet] = await Promise.all([
    Recipe.find({ isPublished: true }).sort('-viewCount').limit(10).select('title cuisine viewCount ratingsAvg'),
    Recipe.find({ isPublished: true }).sort('-ratingsAvg').limit(10).select('title cuisine ratingsAvg ratingsCount'),
    Recipe.aggregate([
      { $match: { isPublished: true } },
      { $group: { _id: '$cuisine', count: { $sum: 1 }, avgRating: { $avg: '$ratingsAvg' } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    Recipe.aggregate([
      { $match: { isPublished: true } },
      { $unwind: '$dietType' },
      { $group: { _id: '$dietType', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  res.status(200).json({ success: true, data: { topViewed, topRated, byCuisine, byDiet } });
});

// GET /api/admin/analytics/engagement  — likes, posts, ratings over time
exports.getEngagement = asyncHandler(async (req, res) => {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [postsOverTime, ratingsOverTime] = await Promise.all([
    Post.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Rating.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 }, avgRating: { $avg: '$overall' } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  res.status(200).json({ success: true, data: { postsOverTime, ratingsOverTime } });
});

// GET /api/admin/users  — user management list
exports.getUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, role } = req.query;
  const query = {};
  if (search) query.$or = [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];
  if (role)   query.role = role;

  const skip  = (Number(page) - 1) * Number(limit);
  const total = await User.countDocuments(query);
  const users = await User.find(query)
    .select('name username email role isVerifiedChef country isActive createdAt')
    .sort('-createdAt')
    .skip(skip)
    .limit(Number(limit));

  res.status(200).json({ success: true, total, data: users });
});

// PUT /api/admin/users/:id/toggle  — activate/deactivate user
exports.toggleUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  user.isActive = !user.isActive;
  await user.save({ validateBeforeSave: false });
  res.status(200).json({ success: true, isActive: user.isActive });
});

// DELETE /api/admin/recipes/:id  — admin force delete recipe
exports.adminDeleteRecipe = asyncHandler(async (req, res) => {
  await Recipe.findByIdAndDelete(req.params.id);
  res.status(200).json({ success: true, message: 'Recipe deleted by admin.' });
});
