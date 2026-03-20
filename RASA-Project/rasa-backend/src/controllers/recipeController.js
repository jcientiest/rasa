const Recipe = require('../models/Recipe');
const User   = require('../models/User');
const { asyncHandler } = require('../middleware/error');

// ── Helper: scale ingredients by persons + apply spice level ──
const buildScaledIngredients = (ingredients, factor, spiceLevel) => {
  return ingredients.map(ing => {
    let qty = parseFloat((ing.baseQty * factor).toFixed(2));
    let extraIngredients = [];

    // Apply spice variant override
    if (ing.spiceVariants && ing.spiceVariants[spiceLevel]) {
      const variant = ing.spiceVariants[spiceLevel];
      if (variant.qty !== undefined && variant.qty !== null) qty = parseFloat((variant.qty * factor).toFixed(2));
      extraIngredients = variant.extraIngredients || [];
    }

    return {
      name:            ing.name,
      scaledQty:       qty,
      unit:            ing.unit,
      pricePerBase:    ing.pricePerBase,
      scaledPrice:     Math.round(ing.pricePerBase * factor),
      isSpice:         ing.isSpice,
      category:        ing.category,
      substitutes:     ing.substitutes,
      extraIngredients,
    };
  });
};

// GET /api/recipes  — list with filters
exports.getRecipes = asyncHandler(async (req, res) => {
  const {
    page = 1, limit = 12,
    cuisine, dietType, category, difficulty,
    search, minCalories, maxCalories,
    sort = '-createdAt',
  } = req.query;

  const query = { isPublished: true };
  if (cuisine)   query.cuisine  = { $regex: cuisine, $options: 'i' };
  if (category)  query.category = category;
  if (difficulty)query.difficulty = difficulty;
  if (dietType)  query.dietType = { $in: dietType.split(',') };
  if (search)    query.$text = { $search: search };
  if (minCalories || maxCalories) {
    query['nutrition.calories'] = {};
    if (minCalories) query['nutrition.calories'].$gte = Number(minCalories);
    if (maxCalories) query['nutrition.calories'].$lte = Number(maxCalories);
  }

  const skip  = (Number(page) - 1) * Number(limit);
  const total = await Recipe.countDocuments(query);
  const recipes = await Recipe.find(query)
    .populate('author', 'name username avatar isVerifiedChef')
    .sort(sort)
    .skip(skip)
    .limit(Number(limit))
    .select('-steps -ingredients');   // lean list, full data on detail

  res.status(200).json({
    success: true,
    total,
    page: Number(page),
    pages: Math.ceil(total / Number(limit)),
    data: recipes,
  });
});

// GET /api/recipes/:id  — full detail with scaling
exports.getRecipe = asyncHandler(async (req, res) => {
  const { persons = 0, spiceLevel = 'medium' } = req.query;

  const recipe = await Recipe.findById(req.params.id)
    .populate('author', 'name username avatar isVerifiedChef bio')
    .populate({ path: 'comments', options: { limit: 10, sort: { createdAt: -1 } }, populate: { path: 'author', select: 'name username avatar' } });

  if (!recipe) return res.status(404).json({ success: false, message: 'Recipe not found.' });

  // Increment view
  recipe.viewCount += 1;
  await recipe.save({ validateBeforeSave: false });

  const effectivePersons = Number(persons) || recipe.baseServings;
  const factor           = effectivePersons / recipe.baseServings;
  const scaledIngredients = buildScaledIngredients(recipe.ingredients, factor, spiceLevel);

  // Calculate costs
  const fullCost = scaledIngredients.reduce((s, i) => s + i.scaledPrice, 0);

  // Calculate scaled nutrition
  const nutrition = {
    calories: Math.round(recipe.nutrition.calories * factor),
    protein:  Math.round(recipe.nutrition.protein  * factor),
    carbs:    Math.round(recipe.nutrition.carbs     * factor),
    fat:      Math.round(recipe.nutrition.fat       * factor),
    fiber:    Math.round(recipe.nutrition.fiber     * factor),
  };

  res.status(200).json({
    success: true,
    data: {
      recipe,
      scaled: {
        persons: effectivePersons,
        spiceLevel,
        ingredients: scaledIngredients,
        fullCost,
        nutrition,
        spiceLevelNote: recipe.spiceLevelNotes[spiceLevel] || '',
      },
    },
  });
});

// POST /api/recipes — create
exports.createRecipe = asyncHandler(async (req, res) => {
  req.body.author = req.user.id;
  if (req.file) req.body.coverImage = req.file.path;
  const recipe = await Recipe.create(req.body);
  res.status(201).json({ success: true, data: recipe });
});

// PUT /api/recipes/:id — update
exports.updateRecipe = asyncHandler(async (req, res) => {
  let recipe = await Recipe.findById(req.params.id);
  if (!recipe) return res.status(404).json({ success: false, message: 'Recipe not found.' });
  if (recipe.author.toString() !== req.user.id && req.user.role !== 'admin')
    return res.status(403).json({ success: false, message: 'Not authorized.' });

  if (req.file) req.body.coverImage = req.file.path;
  recipe = await Recipe.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  res.status(200).json({ success: true, data: recipe });
});

// DELETE /api/recipes/:id
exports.deleteRecipe = asyncHandler(async (req, res) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) return res.status(404).json({ success: false, message: 'Recipe not found.' });
  if (recipe.author.toString() !== req.user.id && req.user.role !== 'admin')
    return res.status(403).json({ success: false, message: 'Not authorized.' });
  await recipe.deleteOne();
  res.status(200).json({ success: true, message: 'Recipe deleted.' });
});

// POST /api/recipes/:id/like
exports.toggleLike = asyncHandler(async (req, res) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) return res.status(404).json({ success: false, message: 'Recipe not found.' });

  const alreadyLiked = recipe.likes.includes(req.user.id);
  const update = alreadyLiked
    ? { $pull: { likes: req.user.id } }
    : { $addToSet: { likes: req.user.id } };

  await Recipe.findByIdAndUpdate(req.params.id, update);
  res.status(200).json({ success: true, liked: !alreadyLiked, likeCount: recipe.likes.length + (alreadyLiked ? -1 : 1) });
});

// POST /api/recipes/:id/save
exports.toggleSave = asyncHandler(async (req, res) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) return res.status(404).json({ success: false, message: 'Recipe not found.' });

  const user = await User.findById(req.user.id);
  const alreadySaved = user.savedRecipes.includes(req.params.id);
  const userUpdate   = alreadySaved ? { $pull: { savedRecipes: req.params.id } } : { $addToSet: { savedRecipes: req.params.id } };
  const recipeUpdate = alreadySaved ? { $inc: { saves: -1 } } : { $inc: { saves: 1 } };

  await User.findByIdAndUpdate(req.user.id, userUpdate);
  await Recipe.findByIdAndUpdate(req.params.id, recipeUpdate);
  res.status(200).json({ success: true, saved: !alreadySaved });
});

// GET /api/recipes/:id/pantry-check
// Compare recipe ingredients against user's pantry
exports.pantryCheck = asyncHandler(async (req, res) => {
  const { persons, spiceLevel = 'medium' } = req.query;
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) return res.status(404).json({ success: false, message: 'Recipe not found.' });

  const PantryItem = require('../models/PantryItem');
  const pantry = await PantryItem.find({ user: req.user.id });
  const pantryMap = {};
  pantry.forEach(p => { pantryMap[p.name.toLowerCase()] = p; });

  const factor = (Number(persons) || recipe.baseServings) / recipe.baseServings;
  const scaled = buildScaledIngredients(recipe.ingredients, factor, spiceLevel);

  const result = scaled.map(ing => {
    const pantryItem = pantryMap[ing.name.toLowerCase()];
    const needed = ing.scaledQty;
    const available = pantryItem ? pantryItem.quantity : 0;
    return {
      name:         ing.name,
      needed,
      unit:         ing.unit,
      available,
      hasEnough:    available >= needed,
      missing:      Math.max(0, needed - available),
      inPantry:     !!pantryItem,
      scaledPrice:  ing.scaledPrice,
    };
  });

  const haveAll      = result.every(i => i.hasEnough);
  const missingItems = result.filter(i => !i.hasEnough);
  const shoppingCost = missingItems.reduce((s, i) => s + i.scaledPrice, 0);

  res.status(200).json({
    success: true,
    data: { ingredients: result, haveAll, missingCount: missingItems.length, shoppingCost },
  });
});
