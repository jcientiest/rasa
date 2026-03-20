const express = require('express');
const router  = express.Router();

const { protect, restrictTo, optionalAuth } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');

const auth      = require('../controllers/authController');
const recipe    = require('../controllers/recipeController');
const pantry    = require('../controllers/pantryController');
const dietPlan  = require('../controllers/dietPlanController');
const social    = require('../controllers/socialController');
const rating    = require('../controllers/ratingController');
const provider  = require('../controllers/providerController');
const chef      = require('../controllers/chefController');
const search    = require('../controllers/searchController');

// AUTH
const authRouter = express.Router();
authRouter.post('/register',          auth.register);
authRouter.post('/login',             auth.login);
authRouter.get('/me',                 protect, auth.getMe);
authRouter.put('/update-profile',     protect, upload.single('avatar'), auth.updateProfile);
authRouter.put('/change-password',    protect, auth.changePassword);
authRouter.get('/notifications',      protect, auth.getNotifications);
authRouter.put('/notifications/read', protect, auth.markNotificationsRead);

// RECIPES
const recipeRouter = express.Router();
recipeRouter.get('/',                         optionalAuth, recipe.getRecipes);
recipeRouter.get('/:id',                      optionalAuth, recipe.getRecipe);
recipeRouter.post('/',                        protect, upload.single('coverImage'), recipe.createRecipe);
recipeRouter.put('/:id',                      protect, upload.single('coverImage'), recipe.updateRecipe);
recipeRouter.delete('/:id',                   protect, recipe.deleteRecipe);
recipeRouter.post('/:id/like',                protect, recipe.toggleLike);
recipeRouter.post('/:id/save',                protect, recipe.toggleSave);
recipeRouter.get('/:id/pantry-check',         protect, recipe.pantryCheck);
recipeRouter.get('/:id/ratings',              optionalAuth, rating.getRecipeRatings);
recipeRouter.get('/:id/ratings/mine',         protect, rating.getMyRating);
recipeRouter.post('/:id/ratings',             protect, upload.array('images', 3), rating.upsertRating);
recipeRouter.delete('/:id/ratings',           protect, rating.deleteRating);

// PANTRY
const pantryRouter = express.Router();
pantryRouter.use(protect);
pantryRouter.get('/',              pantry.getPantry);
pantryRouter.post('/',             pantry.addItem);
pantryRouter.post('/bulk',         pantry.bulkAdd);
pantryRouter.post('/deduct',       pantry.deductIngredients);
pantryRouter.get('/shopping-list', pantry.getShoppingList);
pantryRouter.get('/expiry-alerts', pantry.getExpiryAlerts);
pantryRouter.put('/:id',           pantry.updateItem);
pantryRouter.put('/:id/restock',   pantry.restockItem);
pantryRouter.delete('/:id',        pantry.deleteItem);

// DIET PLANS
const dietRouter = express.Router();
dietRouter.use(protect);
dietRouter.get('/',                  dietPlan.getPlans);
dietRouter.post('/',                 dietPlan.createPlan);
dietRouter.get('/:id',               dietPlan.getPlan);
dietRouter.get('/:id/summary',       dietPlan.getPlanSummary);
dietRouter.put('/:id/meal',          dietPlan.setMeal);
dietRouter.put('/:id/meal/complete', dietPlan.completeMeal);
dietRouter.delete('/:id/meal',       dietPlan.removeMeal);
dietRouter.delete('/:id',            dietPlan.deletePlan);

// SOCIAL
const socialRouter = express.Router();
socialRouter.get('/explore',                  optionalAuth, social.getExplore);
socialRouter.get('/posts/:id',                optionalAuth, social.getPost);
socialRouter.get('/profile/:username/posts',  optionalAuth, social.getUserPosts);
socialRouter.get('/followers/:userId',        social.getFollowers);
socialRouter.get('/following/:userId',        social.getFollowing);
socialRouter.get('/comments/:refType/:refId', social.getComments);
socialRouter.use(protect);
socialRouter.get('/feed',                     social.getFeed);
socialRouter.post('/follow/:userId',          social.toggleFollow);
socialRouter.post('/posts',                   upload.array('images', 5), social.createPost);
socialRouter.delete('/posts/:id',             social.deletePost);
socialRouter.post('/posts/:id/like',          social.togglePostLike);
socialRouter.post('/comments',                social.addComment);
socialRouter.delete('/comments/:id',          social.deleteComment);

// PROVIDERS
const providerRouter = express.Router();
providerRouter.get('/for-recipe/:recipeId',           optionalAuth, provider.getProvidersForRecipe);
providerRouter.get('/:id',                            optionalAuth, provider.getProvider);
providerRouter.use(protect);
providerRouter.post('/',                              upload.single('avatar'), provider.createProvider);
providerRouter.get('/me',                             provider.getMyProvider);
providerRouter.put('/me',                             upload.single('avatar'), provider.updateProvider);
providerRouter.post('/me/recipes/:recipeId',          provider.linkRecipe);
providerRouter.post('/requests',                      provider.createRequest);
providerRouter.get('/requests/mine',                  provider.getMyRequests);
providerRouter.get('/requests/incoming',              provider.getIncomingRequests);
providerRouter.post('/requests/:id/respond',          provider.respondToRequest);
providerRouter.put('/requests/:id/accept/:responseId', provider.acceptResponse);
providerRouter.delete('/requests/:id',                provider.cancelRequest);

// CHEF VERIFICATION
const chefRouter = express.Router();
chefRouter.get('/verified',                       optionalAuth, chef.getVerifiedChefs);
chefRouter.use(protect);
chefRouter.get('/status',                         chef.getMyStatus);
chefRouter.post('/apply',                         chef.applyForVerification);
chefRouter.get('/applications',                   restrictTo('admin'), chef.getApplications);
chefRouter.put('/applications/:userId/approve',   restrictTo('admin'), chef.approveChef);
chefRouter.put('/applications/:userId/reject',    restrictTo('admin'), chef.rejectChef);

// SEARCH
const searchRouter = express.Router();
searchRouter.get('/',            optionalAuth, search.globalSearch);
searchRouter.get('/recipes',     optionalAuth, search.searchRecipes);
searchRouter.get('/ingredients', optionalAuth, search.searchByIngredients);
searchRouter.get('/trending',    optionalAuth, search.getTrending);
searchRouter.get('/suggestions', search.getSuggestions);

// MOUNT
router.use('/auth',       authRouter);
router.use('/recipes',    recipeRouter);
router.use('/pantry',     pantryRouter);
router.use('/diet-plans', dietRouter);
router.use('/social',     socialRouter);
router.use('/providers',  providerRouter);
router.use('/chef',       chefRouter);
router.use('/search',     searchRouter);

// ADMIN
const admin = require('../controllers/adminController');
const adminRouter = express.Router();
adminRouter.use(protect, restrictTo('admin'));
adminRouter.get('/stats',                  admin.getStats);
adminRouter.get('/analytics/users',        admin.getUserGrowth);
adminRouter.get('/analytics/recipes',      admin.getRecipeAnalytics);
adminRouter.get('/analytics/engagement',   admin.getEngagement);
adminRouter.get('/users',                  admin.getUsers);
adminRouter.put('/users/:id/toggle',       admin.toggleUser);
adminRouter.delete('/recipes/:id',         admin.adminDeleteRecipe);

// GAMIFICATION
const gamify = require('../controllers/gamificationController');
const gamifyRouter = express.Router();
gamifyRouter.get('/leaderboard',           gamify.getLeaderboard);
gamifyRouter.get('/badges/:userId',        optionalAuth, gamify.getUserBadges);
gamifyRouter.get('/streak/:userId',        optionalAuth, gamify.getCookingStreak);
gamifyRouter.use(protect);
gamifyRouter.get('/badges',               gamify.getUserBadges);
gamifyRouter.get('/streak',               gamify.getCookingStreak);

router.use('/admin',         adminRouter);
router.use('/gamification',  gamifyRouter);

module.exports = router;
