const DietPlan = require('../models/DietPlan');
const Recipe   = require('../models/Recipe');
const { asyncHandler } = require('../middleware/error');

// Helper: build empty days array for a date range
const buildEmptyDays = (startDate, duration) => {
  const days = [];
  for (let i = 0; i < duration; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    days.push({
      date,
      dayNumber: i + 1,
      meals: [],
      totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0,
    });
  }
  return days;
};

// Helper: recalculate day totals
const recalcDay = (day) => {
  day.totalCalories = day.meals.reduce((s, m) => s + (m.calories || 0), 0);
  day.totalProtein  = day.meals.reduce((s, m) => s + (m.protein  || 0), 0);
  day.totalCarbs    = day.meals.reduce((s, m) => s + (m.carbs    || 0), 0);
  day.totalFat      = day.meals.reduce((s, m) => s + (m.fat      || 0), 0);
};

// GET /api/diet-plans  — user's plans
exports.getPlans = asyncHandler(async (req, res) => {
  const plans = await DietPlan.find({ user: req.user.id, isArchived: false })
    .select('-days')
    .sort('-createdAt');
  res.status(200).json({ success: true, count: plans.length, data: plans });
});

// GET /api/diet-plans/:id  — full plan with days
exports.getPlan = asyncHandler(async (req, res) => {
  const plan = await DietPlan.findOne({ _id: req.params.id, user: req.user.id })
    .populate({
      path: 'days.meals.recipe',
      select: 'title coverImage cuisine nutrition baseServings',
    });
  if (!plan) return res.status(404).json({ success: false, message: 'Plan not found.' });
  res.status(200).json({ success: true, data: plan });
});

// POST /api/diet-plans  — create new plan
exports.createPlan = asyncHandler(async (req, res) => {
  const { title, startDate, duration = 30 } = req.body;
  const user = req.user;

  const start = new Date(startDate);
  const end   = new Date(start);
  end.setDate(end.getDate() + Number(duration) - 1);

  const plan = await DietPlan.create({
    user:      user.id,
    title,
    startDate: start,
    endDate:   end,
    duration:  Number(duration),
    goals: {
      dailyCalories:     user.healthGoals?.dailyCalories || 2000,
      proteinTarget:     user.healthGoals?.proteinTarget || 50,
      carbTarget:        user.healthGoals?.carbTarget    || 250,
      fatTarget:         user.healthGoals?.fatTarget     || 65,
      goal:              user.healthGoals?.goal          || 'maintain',
      dietType:          user.preferences?.dietType      || 'none',
      preferredCuisines: user.preferences?.cuisines      || [],
      defaultSpiceLevel: user.preferences?.spiceLevel    || 'medium',
    },
    days: buildEmptyDays(start, Number(duration)),
  });

  res.status(201).json({ success: true, data: plan });
});

// PUT /api/diet-plans/:id/meal  — add/update a meal in a day
exports.setMeal = asyncHandler(async (req, res) => {
  const { dayNumber, mealType, recipeId, customMeal, servings = 1, spiceLevel } = req.body;
  const plan = await DietPlan.findOne({ _id: req.params.id, user: req.user.id });
  if (!plan) return res.status(404).json({ success: false, message: 'Plan not found.' });

  const day = plan.days.find(d => d.dayNumber === dayNumber);
  if (!day) return res.status(404).json({ success: false, message: `Day ${dayNumber} not found.` });

  // Get nutrition from recipe if provided
  let calories = 0, protein = 0, carbs = 0, fat = 0;
  if (recipeId) {
    const recipe = await Recipe.findById(recipeId).select('nutrition baseServings');
    if (recipe) {
      const factor = servings / recipe.baseServings;
      calories = Math.round(recipe.nutrition.calories * factor);
      protein  = Math.round(recipe.nutrition.protein  * factor);
      carbs    = Math.round(recipe.nutrition.carbs    * factor);
      fat      = Math.round(recipe.nutrition.fat      * factor);
    }
  }

  // Upsert meal slot
  const existingIdx = day.meals.findIndex(m => m.mealType === mealType);
  const mealData = {
    mealType,
    recipe:     recipeId || null,
    customMeal: customMeal || '',
    servings:   Number(servings),
    spiceLevel: spiceLevel || plan.goals.defaultSpiceLevel,
    isCompleted: false,
    calories, protein, carbs, fat,
  };

  if (existingIdx >= 0) {
    day.meals[existingIdx] = mealData;
  } else {
    day.meals.push(mealData);
  }

  recalcDay(day);
  await plan.save();
  res.status(200).json({ success: true, data: { day } });
});

// PUT /api/diet-plans/:id/meal/complete  — mark meal as completed
exports.completeMeal = asyncHandler(async (req, res) => {
  const { dayNumber, mealType } = req.body;
  const plan = await DietPlan.findOne({ _id: req.params.id, user: req.user.id });
  if (!plan) return res.status(404).json({ success: false, message: 'Plan not found.' });

  const day  = plan.days.find(d => d.dayNumber === dayNumber);
  const meal = day?.meals.find(m => m.mealType === mealType);
  if (!meal) return res.status(404).json({ success: false, message: 'Meal not found.' });

  meal.isCompleted = !meal.isCompleted;

  // Calculate adherence
  const totalMeals    = plan.days.flatMap(d => d.meals).length;
  const completedMeals= plan.days.flatMap(d => d.meals).filter(m => m.isCompleted).length;
  plan.adherencePercent = totalMeals ? Math.round((completedMeals / totalMeals) * 100) : 0;

  await plan.save();
  res.status(200).json({ success: true, completed: meal.isCompleted, adherence: plan.adherencePercent });
});

// DELETE /api/diet-plans/:id/meal  — remove a meal
exports.removeMeal = asyncHandler(async (req, res) => {
  const { dayNumber, mealType } = req.body;
  const plan = await DietPlan.findOne({ _id: req.params.id, user: req.user.id });
  if (!plan) return res.status(404).json({ success: false, message: 'Plan not found.' });

  const day = plan.days.find(d => d.dayNumber === dayNumber);
  if (!day) return res.status(404).json({ success: false, message: 'Day not found.' });
  day.meals = day.meals.filter(m => m.mealType !== mealType);
  recalcDay(day);
  await plan.save();
  res.status(200).json({ success: true, message: 'Meal removed.' });
});

// GET /api/diet-plans/:id/summary  — weekly/monthly nutrition summary
exports.getPlanSummary = asyncHandler(async (req, res) => {
  const plan = await DietPlan.findOne({ _id: req.params.id, user: req.user.id });
  if (!plan) return res.status(404).json({ success: false, message: 'Plan not found.' });

  const daysWithMeals = plan.days.filter(d => d.meals.length > 0);
  const avgCalories   = daysWithMeals.length
    ? Math.round(daysWithMeals.reduce((s, d) => s + d.totalCalories, 0) / daysWithMeals.length)
    : 0;

  const weeklyBreakdown = [];
  for (let w = 0; w < Math.ceil(plan.duration / 7); w++) {
    const weekDays = plan.days.slice(w * 7, (w + 1) * 7);
    weeklyBreakdown.push({
      week: w + 1,
      avgCalories: weekDays.length
        ? Math.round(weekDays.reduce((s, d) => s + d.totalCalories, 0) / weekDays.length)
        : 0,
      totalProtein: Math.round(weekDays.reduce((s, d) => s + d.totalProtein, 0)),
      mealsPlanned: weekDays.flatMap(d => d.meals).length,
    });
  }

  res.status(200).json({
    success: true,
    data: {
      title:             plan.title,
      duration:          plan.duration,
      adherencePercent:  plan.adherencePercent,
      avgDailyCalories:  avgCalories,
      goals:             plan.goals,
      weeklyBreakdown,
    },
  });
});

// DELETE /api/diet-plans/:id
exports.deletePlan = asyncHandler(async (req, res) => {
  await DietPlan.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  res.status(200).json({ success: true, message: 'Plan deleted.' });
});
