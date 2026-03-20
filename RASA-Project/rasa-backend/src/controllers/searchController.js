const Recipe   = require('../models/Recipe');
const User     = require('../models/User');
const Provider = require('../models/Provider');
const { asyncHandler } = require('../middleware/error');

// GET /api/search  — unified search across all entities
exports.globalSearch = asyncHandler(async (req, res) => {
  const { q, type = 'all', page = 1, limit = 10 } = req.query;
  if (!q || q.trim().length < 2)
    return res.status(400).json({ success: false, message: 'Query must be at least 2 characters.' });

  const skip   = (Number(page) - 1) * Number(limit);
  const regex  = { $regex: q.trim(), $options: 'i' };
  const results = {};

  if (type === 'all' || type === 'recipes') {
    results.recipes = await Recipe.find({
      isPublished: true,
      $or: [{ title: regex }, { tags: regex }, { cuisine: regex }, { description: regex }],
    })
      .select('title coverImage cuisine ratingsAvg ratingsCount nutrition baseServings')
      .populate('author', 'name username avatar isVerifiedChef')
      .sort('-ratingsAvg')
      .skip(type === 'recipes' ? skip : 0)
      .limit(type === 'recipes' ? Number(limit) : 6);
  }

  if (type === 'all' || type === 'users') {
    results.users = await User.find({
      isActive: true,
      $or: [{ name: regex }, { username: regex }, { bio: regex }],
    })
      .select('name username avatar bio isVerifiedChef country')
      .sort('-followers')
      .skip(type === 'users' ? skip : 0)
      .limit(type === 'users' ? Number(limit) : 4);
  }

  if (type === 'all' || type === 'providers') {
    results.providers = await Provider.find({
      isActive: true,
      $or: [{ name: regex }, { 'location.city': regex }, { 'location.country': regex }, { cuisines: regex }],
    })
      .populate('user', 'name username avatar')
      .sort('-ratingsAvg')
      .skip(type === 'providers' ? skip : 0)
      .limit(type === 'providers' ? Number(limit) : 4);
  }

  res.status(200).json({ success: true, query: q, data: results });
});

// GET /api/search/recipes  — advanced recipe search with all filters
exports.searchRecipes = asyncHandler(async (req, res) => {
  const {
    q,
    cuisine, dietType, category, difficulty,
    minCalories, maxCalories,
    minProtein, maxProtein,
    minTime, maxTime,
    maxCost,
    spiceLevel,
    sort = '-ratingsAvg',
    page = 1, limit = 12,
  } = req.query;

  const query = { isPublished: true };

  // Text search
  if (q && q.trim()) {
    query.$or = [
      { title:       { $regex: q.trim(), $options: 'i' } },
      { description: { $regex: q.trim(), $options: 'i' } },
      { tags:        { $regex: q.trim(), $options: 'i' } },
      { cuisine:     { $regex: q.trim(), $options: 'i' } },
    ];
  }

  // Filters
  if (cuisine)    query.cuisine    = { $regex: cuisine, $options: 'i' };
  if (category)   query.category   = category;
  if (difficulty) query.difficulty = difficulty;
  if (spiceLevel) query.defaultSpiceLevel = spiceLevel;

  if (dietType) {
    const types = dietType.split(',').map(t => t.trim());
    query.dietType = { $all: types };
  }

  if (minCalories || maxCalories) {
    query['nutrition.calories'] = {};
    if (minCalories) query['nutrition.calories'].$gte = Number(minCalories);
    if (maxCalories) query['nutrition.calories'].$lte = Number(maxCalories);
  }

  if (minProtein || maxProtein) {
    query['nutrition.protein'] = {};
    if (minProtein) query['nutrition.protein'].$gte = Number(minProtein);
    if (maxProtein) query['nutrition.protein'].$lte = Number(maxProtein);
  }

  if (minTime || maxTime) {
    query.totalTime = {};
    if (minTime) query.totalTime.$gte = Number(minTime);
    if (maxTime) query.totalTime.$lte = Number(maxTime);
  }

  const skip   = (Number(page) - 1) * Number(limit);
  const total  = await Recipe.countDocuments(query);
  const recipes = await Recipe.find(query)
    .populate('author', 'name username avatar isVerifiedChef')
    .select('title coverImage cuisine category difficulty totalTime baseServings nutrition ratingsAvg ratingsCount dietType defaultSpiceLevel')
    .sort(sort)
    .skip(skip)
    .limit(Number(limit));

  // Build filter facets (for frontend filter panel)
  const [cuisineFacets, categoryFacets] = await Promise.all([
    Recipe.aggregate([
      { $match: { isPublished: true } },
      { $group: { _id: '$cuisine', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 20 },
    ]),
    Recipe.aggregate([
      { $match: { isPublished: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  res.status(200).json({
    success: true,
    total,
    page:  Number(page),
    pages: Math.ceil(total / Number(limit)),
    facets: { cuisines: cuisineFacets, categories: categoryFacets },
    data: recipes,
  });
});

// GET /api/search/ingredient  — find recipes by available ingredients
exports.searchByIngredients = asyncHandler(async (req, res) => {
  const { ingredients, matchType = 'any' } = req.query;
  if (!ingredients)
    return res.status(400).json({ success: false, message: 'Provide ingredients as comma-separated string.' });

  const ingList = ingredients.split(',').map(i => i.trim().toLowerCase()).filter(Boolean);
  if (!ingList.length) return res.status(400).json({ success: false, message: 'No valid ingredients provided.' });

  const ingRegexes = ingList.map(i => ({ 'ingredients.name': { $regex: i, $options: 'i' } }));

  const query = {
    isPublished: true,
    [matchType === 'all' ? '$and' : '$or']: ingRegexes,
  };

  const recipes = await Recipe.find(query)
    .select('title coverImage cuisine nutrition baseServings ratingsAvg ingredients dietType')
    .populate('author', 'name username avatar isVerifiedChef')
    .limit(20);

  // Score: how many of the user's ingredients does each recipe use
  const scored = recipes.map(r => {
    const recipeIngNames = r.ingredients.map(i => i.name.toLowerCase());
    const matched = ingList.filter(i => recipeIngNames.some(n => n.includes(i)));
    const missing = r.ingredients
      .filter(i => !ingList.some(u => i.name.toLowerCase().includes(u)))
      .map(i => i.name);

    return {
      recipe:        r,
      matchedCount:  matched.length,
      totalNeeded:   r.ingredients.length,
      matchPercent:  Math.round((matched.length / r.ingredients.length) * 100),
      missingItems:  missing,
      canMakeNow:    missing.length === 0,
    };
  });

  scored.sort((a, b) => b.matchPercent - a.matchPercent);

  res.status(200).json({
    success: true,
    searchedIngredients: ingList,
    count: scored.length,
    data: scored,
  });
});

// GET /api/search/trending  — trending recipes this week
exports.getTrending = asyncHandler(async (req, res) => {
  const { limit = 10, cuisine } = req.query;
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const query = { isPublished: true, createdAt: { $gte: sevenDaysAgo } };
  if (cuisine) query.cuisine = { $regex: cuisine, $options: 'i' };

  const recipes = await Recipe.find({ isPublished: true })
    .select('title coverImage cuisine ratingsAvg ratingsCount viewCount likes nutrition')
    .populate('author', 'name username avatar isVerifiedChef')
    .sort({ viewCount: -1, ratingsAvg: -1 })
    .limit(Number(limit));

  res.status(200).json({ success: true, data: recipes });
});

// GET /api/search/suggestions  — autocomplete (fast, lightweight)
exports.getSuggestions = asyncHandler(async (req, res) => {
  const { q } = req.query;
  if (!q || q.length < 1) return res.status(200).json({ success: true, data: [] });

  const regex = { $regex: `^${q.trim()}`, $options: 'i' };

  const [recipes, cuisines] = await Promise.all([
    Recipe.find({ title: regex, isPublished: true })
      .select('title coverImage cuisine').limit(5),
    Recipe.distinct('cuisine', { cuisine: regex, isPublished: true }),
  ]);

  const suggestions = [
    ...recipes.map(r => ({ type: 'recipe', label: r.title, id: r._id, image: r.coverImage })),
    ...cuisines.slice(0, 3).map(c => ({ type: 'cuisine', label: c })),
  ];

  res.status(200).json({ success: true, data: suggestions });
});
