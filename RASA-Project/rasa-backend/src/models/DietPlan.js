const mongoose = require('mongoose');

// A single meal slot in the plan
const mealSlotSchema = new mongoose.Schema({
  mealType: { type: String, enum: ['breakfast','lunch','dinner','snack'], required: true },
  recipe:   { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe', default: null },
  customMeal: { type: String, default: '' },     // free-text if no recipe
  servings:   { type: Number, default: 1 },
  spiceLevel: { type: String, enum: ['mild','medium','spicy'], default: 'medium' },
  isCompleted:{ type: Boolean, default: false },
  calories:   { type: Number, default: 0 },
  protein:    { type: Number, default: 0 },
  carbs:      { type: Number, default: 0 },
  fat:        { type: Number, default: 0 },
}, { _id: false });

// One day in the plan
const daySchema = new mongoose.Schema({
  date:       { type: Date, required: true },
  dayNumber:  { type: Number, required: true },
  meals:      [mealSlotSchema],
  totalCalories: { type: Number, default: 0 },
  totalProtein:  { type: Number, default: 0 },
  totalCarbs:    { type: Number, default: 0 },
  totalFat:      { type: Number, default: 0 },
  notes:      { type: String, default: '' },
}, { _id: false });

const dietPlanSchema = new mongoose.Schema(
  {
    user:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },

    // Plan period
    startDate: { type: Date, required: true },
    endDate:   { type: Date, required: true },
    duration:  { type: Number, required: true }, // days

    // Goals snapshot (copied from user at plan creation time)
    goals: {
      dailyCalories: { type: Number, default: 2000 },
      proteinTarget: { type: Number, default: 50 },
      carbTarget:    { type: Number, default: 250 },
      fatTarget:     { type: Number, default: 65 },
      goal:          { type: String, enum: ['maintain','loseWeight','gainMuscle','eatHealthier'], default: 'maintain' },
      dietType:      { type: String, default: 'none' },
      preferredCuisines: [{ type: String }],
      defaultSpiceLevel: { type: String, enum: ['mild','medium','spicy'], default: 'medium' },
    },

    // The calendar
    days: [daySchema],

    // Plan-level summary
    avgDailyCalories: { type: Number, default: 0 },
    adherencePercent: { type: Number, default: 0 }, // % of meals completed

    isActive:  { type: Boolean, default: true },
    isArchived:{ type: Boolean, default: false },
  },
  { timestamps: true }
);

dietPlanSchema.index({ user: 1, isActive: 1 });
dietPlanSchema.index({ user: 1, startDate: 1 });

// Helper: recalculate day totals
dietPlanSchema.methods.recalcDay = function (dayIndex) {
  const day = this.days[dayIndex];
  if (!day) return;
  day.totalCalories = day.meals.reduce((s, m) => s + (m.calories || 0), 0);
  day.totalProtein  = day.meals.reduce((s, m) => s + (m.protein  || 0), 0);
  day.totalCarbs    = day.meals.reduce((s, m) => s + (m.carbs    || 0), 0);
  day.totalFat      = day.meals.reduce((s, m) => s + (m.fat      || 0), 0);
};

module.exports = mongoose.model('DietPlan', dietPlanSchema);
