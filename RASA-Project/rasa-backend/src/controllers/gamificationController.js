const Recipe   = require('../models/Recipe');
const Rating   = require('../models/Rating');
const Post     = require('../models/Post');
const User     = require('../models/User');
const DietPlan = require('../models/DietPlan');
const { asyncHandler } = require('../middleware/error');

// Badge definitions — earned automatically based on activity
const BADGE_RULES = [
  { id: 'first_recipe',    label: 'First Recipe',      icon: '🍽️',  desc: 'Published your first recipe',         check: async (userId) => (await Recipe.countDocuments({ author: userId })) >= 1 },
  { id: 'five_recipes',    label: 'Recipe Creator',    icon: '👨‍🍳', desc: 'Published 5 or more recipes',          check: async (userId) => (await Recipe.countDocuments({ author: userId })) >= 5 },
  { id: 'top_rated',       label: 'Top Rated',         icon: '⭐',  desc: 'A recipe with avg rating above 4.5',   check: async (userId) => !!(await Recipe.findOne({ author: userId, ratingsAvg: { $gte: 4.5 } })) },
  { id: 'protein_master',  label: 'Protein Master',    icon: '💪',  desc: 'Published 3 high-protein recipes',     check: async (userId) => (await Recipe.countDocuments({ author: userId, 'nutrition.protein': { $gte: 20 } })) >= 3 },
  { id: 'globe_trotter',   label: 'Globe Trotter',     icon: '🌍',  desc: '3 recipes from different cuisines',    check: async (userId) => (await Recipe.distinct('cuisine', { author: userId })).length >= 3 },
  { id: 'social_butterfly',label: 'Social Butterfly',  icon: '🦋',  desc: 'Reached 10 followers',                 check: async (userId) => { const u = await User.findById(userId).select('followers'); return u?.followers.length >= 10; } },
  { id: 'hundred_likes',   label: 'Century Club',      icon: '❤️',  desc: 'A recipe with 100+ likes',             check: async (userId) => !!(await Recipe.findOne({ author: userId, $expr: { $gte: [{ $size: '$likes' }, 100] } })) },
  { id: 'community_voice', label: 'Community Voice',   icon: '💬',  desc: 'Wrote 20 or more reviews',             check: async (userId) => (await Rating.countDocuments({ user: userId, review: { $ne: '' } })) >= 20 },
];

// GET /api/gamification/badges/:userId  — get user's earned badges
exports.getUserBadges = asyncHandler(async (req, res) => {
  const userId = req.params.userId || req.user.id;

  const results = await Promise.all(
    BADGE_RULES.map(async rule => ({
      ...rule,
      earned: await rule.check(userId),
    }))
  );

  const earned  = results.filter(b => b.earned);
  const pending = results.filter(b => !b.earned);

  res.status(200).json({
    success: true,
    data: {
      earned:  earned.map(({ check, ...b }) => b),
      pending: pending.map(({ check, ...b }) => b),
      count:   earned.length,
    },
  });
});

// GET /api/gamification/leaderboard  — top contributors
exports.getLeaderboard = asyncHandler(async (req, res) => {
  const { type = 'recipes', limit = 10 } = req.query;

  let leaderboard;

  if (type === 'recipes') {
    leaderboard = await Recipe.aggregate([
      { $match: { isPublished: true } },
      { $group: { _id: '$author', recipeCount: { $sum: 1 }, totalViews: { $sum: '$viewCount' }, avgRating: { $avg: '$ratingsAvg' } } },
      { $sort: { recipeCount: -1 } },
      { $limit: Number(limit) },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $project: { 'user.name': 1, 'user.username': 1, 'user.avatar': 1, 'user.isVerifiedChef': 1, recipeCount: 1, totalViews: 1, avgRating: 1 } },
    ]);
  } else if (type === 'followers') {
    leaderboard = await User.find({ isActive: true })
      .select('name username avatar isVerifiedChef followers')
      .sort({ 'followers.length': -1 })
      .limit(Number(limit))
      .lean();
    leaderboard = leaderboard.map((u, i) => ({ ...u, rank: i + 1, followerCount: u.followers?.length || 0 }));
  } else if (type === 'ratings') {
    leaderboard = await Rating.aggregate([
      { $group: { _id: '$user', reviewCount: { $sum: 1 }, avgGiven: { $avg: '$overall' } } },
      { $sort: { reviewCount: -1 } },
      { $limit: Number(limit) },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $project: { 'user.name': 1, 'user.username': 1, 'user.avatar': 1, reviewCount: 1, avgGiven: 1 } },
    ]);
  }

  res.status(200).json({ success: true, type, data: leaderboard });
});

// GET /api/gamification/streak/:userId  — cooking streak (days with completed diet plan meals)
exports.getCookingStreak = asyncHandler(async (req, res) => {
  const userId = req.params.userId || req.user.id;
  const plans = await DietPlan.find({ user: userId, isActive: true }).select('days');
  if (!plans.length) return res.status(200).json({ success: true, data: { streak: 0, longestStreak: 0 } });

  // Flatten all completed days across all plans
  const completedDates = new Set();
  plans.forEach(plan => {
    plan.days.forEach(day => {
      const allDone = day.meals.length > 0 && day.meals.every(m => m.isCompleted);
      if (allDone) completedDates.add(new Date(day.date).toDateString());
    });
  });

  // Calculate current streak (consecutive days ending today/yesterday)
  let streak = 0;
  let longestStreak = 0;
  let currentStreak = 0;
  let checkDate = new Date();

  for (let i = 0; i < 365; i++) {
    const dateStr = checkDate.toDateString();
    if (completedDates.has(dateStr)) {
      currentStreak++;
      longestStreak = Math.max(longestStreak, currentStreak);
      if (i === 0) streak = currentStreak;
    } else {
      if (i > 0) break; // streak broken
    }
    checkDate.setDate(checkDate.getDate() - 1);
  }

  res.status(200).json({ success: true, data: { streak, longestStreak, totalCompletedDays: completedDates.size } });
});
