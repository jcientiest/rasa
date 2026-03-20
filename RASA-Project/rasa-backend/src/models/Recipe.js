const mongoose = require('mongoose');

// ── Sub-schema: one ingredient entry ──
const ingredientSchema = new mongoose.Schema({
  name:         { type: String, required: true },
  baseQty:      { type: Number, required: true },
  unit:         { type: String, required: true },
  pricePerBase: { type: Number, default: 0 },
  isSpice:      { type: Boolean, default: false },
  category:     { type: String, enum: ['produce','protein','dairy','grain','spice','oil','other'], default: 'other' },

  // Spice level variants — overrides baseQty per level
  spiceVariants: {
    mild:   { qty: Number, extraIngredients: [String] },
    medium: { qty: Number, extraIngredients: [String] },
    spicy:  { qty: Number, extraIngredients: [String] },
  },

  // Substitutions
  substitutes: [{ name: String, note: String }],
}, { _id: false });

// ── Sub-schema: cooking step ──
const stepSchema = new mongoose.Schema({
  stepNumber:  { type: Number, required: true },
  title:       { type: String, required: true },
  description: { type: String, required: true },
  timerSeconds:{ type: Number, default: 0 },
  tip:         { type: String, default: '' },
}, { _id: false });

// ── Sub-schema: nutrition (per base serving) ──
const nutritionSchema = new mongoose.Schema({
  calories: { type: Number, default: 0 },
  protein:  { type: Number, default: 0 },
  carbs:    { type: Number, default: 0 },
  fat:      { type: Number, default: 0 },
  fiber:    { type: Number, default: 0 },
  sodium:   { type: Number, default: 0 },
}, { _id: false });

// ── Main Recipe schema ──
const recipeSchema = new mongoose.Schema(
  {
    title:        { type: String, required: true, trim: true },
    description:  { type: String, required: true },
    author:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    coverImage:   { type: String, default: '' },
    images:       [{ type: String }],

    // Classification
    cuisine:      { type: String, required: true },
    region:       { type: String, default: '' },
    category:     { type: String, enum: ['breakfast','lunch','dinner','snack','dessert','drink','other'], default: 'other' },
    dietType:     [{ type: String, enum: ['vegetarian','vegan','keto','paleo','glutenFree','dairyFree'] }],

    // Time & difficulty
    prepTime:     { type: Number, default: 0 },  // minutes
    cookTime:     { type: Number, default: 0 },
    totalTime:    { type: Number, default: 0 },
    difficulty:   { type: String, enum: ['easy','medium','hard'], default: 'easy' },
    baseServings: { type: Number, default: 2 },

    // ── Spice level system ──
    defaultSpiceLevel: { type: String, enum: ['mild','medium','spicy'], default: 'medium' },
    spiceLevelNotes: {
      mild:   { type: String, default: '' },
      medium: { type: String, default: '' },
      spicy:  { type: String, default: '' },
    },

    // Ingredients & steps
    ingredients: [ingredientSchema],
    steps:       [stepSchema],
    nutrition:   nutritionSchema,

    // Videos
    videos: [
      {
        youtubeId: String,
        title:     String,
        duration:  String,
      }
    ],

    // Social
    likes:    [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    comments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Comment' }],
    saves:    { type: Number, default: 0 },

    // Rating
    ratingsAvg:   { type: Number, default: 0, min: 0, max: 5 },
    ratingsCount: { type: Number, default: 0 },

    // Meta
    tags:       [{ type: String }],
    isPublished:{ type: Boolean, default: true },
    viewCount:  { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for fast search
recipeSchema.index({ title: 'text', description: 'text', tags: 'text' });
recipeSchema.index({ cuisine: 1, dietType: 1 });
recipeSchema.index({ ratingsAvg: -1 });
recipeSchema.index({ createdAt: -1 });

// Virtual: like count
recipeSchema.virtual('likeCount').get(function () { return this.likes.length; });

// Auto-set totalTime
recipeSchema.pre('save', function (next) {
  this.totalTime = this.prepTime + this.cookTime;
  next();
});

module.exports = mongoose.model('Recipe', recipeSchema);
