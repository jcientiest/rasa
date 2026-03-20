const { body, query, param, validationResult } = require('express-validator');

// ── Run validation and return errors ──
exports.validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors:  errors.array().map(e => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

// ── Auth ──
exports.registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required.').isLength({ max: 60 }).withMessage('Name max 60 chars.'),
  body('username').trim().notEmpty().withMessage('Username is required.').isLength({ min: 3, max: 30 }).withMessage('Username must be 3–30 chars.').matches(/^[a-z0-9_]+$/).withMessage('Username: lowercase letters, numbers, underscore only.'),
  body('email').isEmail().withMessage('Valid email required.').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
];

exports.loginRules = [
  body('email').isEmail().withMessage('Valid email required.').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required.'),
];

exports.changePasswordRules = [
  body('currentPassword').notEmpty().withMessage('Current password required.'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters.'),
];

// ── Recipe ──
exports.createRecipeRules = [
  body('title').trim().notEmpty().withMessage('Title is required.').isLength({ max: 100 }).withMessage('Title max 100 chars.'),
  body('description').trim().notEmpty().withMessage('Description is required.'),
  body('cuisine').trim().notEmpty().withMessage('Cuisine is required.'),
  body('baseServings').isInt({ min: 1, max: 100 }).withMessage('Servings must be 1–100.'),
  body('prepTime').isInt({ min: 0 }).withMessage('Prep time must be a positive number.'),
  body('cookTime').isInt({ min: 0 }).withMessage('Cook time must be a positive number.'),
];

// ── Pantry ──
exports.pantryItemRules = [
  body('name').trim().notEmpty().withMessage('Ingredient name is required.'),
  body('quantity').isFloat({ min: 0 }).withMessage('Quantity must be 0 or more.'),
  body('unit').trim().notEmpty().withMessage('Unit is required.'),
  body('category').optional().isIn(['produce','protein','dairy','grain','spice','oil','other']).withMessage('Invalid category.'),
  body('expiryDate').optional({ nullable: true }).isISO8601().withMessage('Invalid expiry date format.'),
];

// ── Diet Plan ──
exports.createPlanRules = [
  body('title').trim().notEmpty().withMessage('Plan title is required.'),
  body('startDate').isISO8601().withMessage('Valid start date required.'),
  body('duration').isInt({ min: 1, max: 365 }).withMessage('Duration must be 1–365 days.'),
];

exports.setMealRules = [
  body('dayNumber').isInt({ min: 1 }).withMessage('Valid day number required.'),
  body('mealType').isIn(['breakfast','lunch','dinner','snack']).withMessage('Invalid meal type.'),
  body('servings').optional().isFloat({ min: 0.5 }).withMessage('Servings must be at least 0.5.'),
  body('spiceLevel').optional().isIn(['mild','medium','spicy']).withMessage('Invalid spice level.'),
];

// ── Rating ──
exports.ratingRules = [
  body('overall').isInt({ min: 1, max: 5 }).withMessage('Overall rating must be 1–5.'),
  body('taste').optional({ nullable: true }).isInt({ min: 1, max: 5 }).withMessage('Taste rating must be 1–5.'),
  body('difficulty').optional({ nullable: true }).isInt({ min: 1, max: 5 }).withMessage('Difficulty rating must be 1–5.'),
  body('costAccuracy').optional({ nullable: true }).isInt({ min: 1, max: 5 }).withMessage('Cost accuracy rating must be 1–5.'),
  body('review').optional().isLength({ max: 1000 }).withMessage('Review max 1000 chars.'),
];

// ── Comment ──
exports.commentRules = [
  body('content').trim().notEmpty().withMessage('Comment content required.').isLength({ max: 1000 }).withMessage('Comment max 1000 chars.'),
  body('refType').isIn(['Recipe','Post']).withMessage('refType must be Recipe or Post.'),
  body('refId').isMongoId().withMessage('Invalid refId.'),
];

// ── Provider ──
exports.providerRules = [
  body('name').trim().notEmpty().withMessage('Provider name required.'),
  body('type').isIn(['restaurant','homeChef','caterer','streetFood']).withMessage('Invalid provider type.'),
  body('location.city').trim().notEmpty().withMessage('City required.'),
  body('location.country').trim().notEmpty().withMessage('Country required.'),
];

exports.requestRules = [
  body('recipe').isMongoId().withMessage('Valid recipe ID required.'),
  body('location.city').trim().notEmpty().withMessage('City required.'),
  body('location.country').trim().notEmpty().withMessage('Country required.'),
  body('serviceType').isIn(['delivery','dineIn','takeaway','virtual','mealKit']).withMessage('Invalid service type.'),
  body('servings').optional().isInt({ min: 1 }).withMessage('Servings must be at least 1.'),
  body('budget').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('Budget must be positive.'),
];

// ── Search ──
exports.searchRules = [
  query('q').optional().isLength({ min: 1, max: 100 }).withMessage('Query must be 1–100 chars.'),
];
