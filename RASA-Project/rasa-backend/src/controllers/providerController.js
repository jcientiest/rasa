const Provider      = require('../models/Provider');
const RecipeRequest = require('../models/RecipeRequest');
const User          = require('../models/User');
const { asyncHandler } = require('../middleware/error');

// ─────────────────────────────────────────────
// PROVIDER PROFILE
// ─────────────────────────────────────────────

// POST /api/providers  — create provider profile
exports.createProvider = asyncHandler(async (req, res) => {
  // One provider profile per user
  const existing = await Provider.findOne({ user: req.user.id });
  if (existing) return res.status(400).json({ success: false, message: 'You already have a provider profile.' });

  req.body.user = req.user.id;
  if (req.file) req.body.avatar = req.file.path;

  const provider = await Provider.create(req.body);
  res.status(201).json({ success: true, data: provider });
});

// GET /api/providers/me
exports.getMyProvider = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user.id }).populate('servedRecipes', 'title coverImage cuisine');
  if (!provider) return res.status(404).json({ success: false, message: 'No provider profile found.' });
  res.status(200).json({ success: true, data: provider });
});

// PUT /api/providers/me
exports.updateProvider = asyncHandler(async (req, res) => {
  if (req.file) req.body.avatar = req.file.path;
  const provider = await Provider.findOneAndUpdate(
    { user: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!provider) return res.status(404).json({ success: false, message: 'Provider profile not found.' });
  res.status(200).json({ success: true, data: provider });
});

// GET /api/providers/:id — public profile
exports.getProvider = asyncHandler(async (req, res) => {
  const provider = await Provider.findById(req.params.id)
    .populate('user', 'name username avatar')
    .populate('servedRecipes', 'title coverImage cuisine ratingsAvg');
  if (!provider) return res.status(404).json({ success: false, message: 'Provider not found.' });
  res.status(200).json({ success: true, data: provider });
});

// POST /api/providers/me/recipes/:recipeId  — link a recipe
exports.linkRecipe = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user.id });
  if (!provider) return res.status(404).json({ success: false, message: 'Provider profile not found.' });

  const alreadyLinked = provider.servedRecipes.includes(req.params.recipeId);
  const update = alreadyLinked
    ? { $pull:     { servedRecipes: req.params.recipeId } }
    : { $addToSet: { servedRecipes: req.params.recipeId } };

  await Provider.findOneAndUpdate({ user: req.user.id }, update);
  res.status(200).json({ success: true, linked: !alreadyLinked });
});

// GET /api/providers/for-recipe/:recipeId  — find providers who serve a recipe
exports.getProvidersForRecipe = asyncHandler(async (req, res) => {
  const { city, country, lat, lng, radius = 50 } = req.query;

  const query = {
    servedRecipes: req.params.recipeId,
    isActive: true,
  };

  let providers;

  // Geo search if coordinates given
  if (lat && lng) {
    providers = await Provider.find({
      ...query,
      'location.coordinates': {
        $near: {
          $geometry:    { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: Number(radius) * 1000, // km → meters
        },
      },
    }).populate('user', 'name username avatar');
  } else {
    // City/country filter fallback
    if (city)    query['location.city']    = { $regex: city,    $options: 'i' };
    if (country) query['location.country'] = { $regex: country, $options: 'i' };
    providers = await Provider.find(query).populate('user', 'name username avatar');
  }

  res.status(200).json({ success: true, count: providers.length, data: providers });
});

// ─────────────────────────────────────────────
// RECIPE REQUESTS
// ─────────────────────────────────────────────

// POST /api/providers/requests  — user raises a request
exports.createRequest = asyncHandler(async (req, res) => {
  req.body.user = req.user.id;
  const request = await RecipeRequest.create(req.body);
  await request.populate([
    { path: 'recipe', select: 'title coverImage cuisine' },
    { path: 'user',   select: 'name username avatar' },
  ]);

  // Notify nearby providers who serve this recipe
  const nearbyProviders = await Provider.find({
    servedRecipes: req.body.recipe,
    isActive: true,
    'location.city': { $regex: req.body.location.city, $options: 'i' },
  }).populate('user', '_id');

  if (nearbyProviders.length) {
    const notif = {
      type:    'lowStock', // reusing type — in production add 'newRequest' type
      message: `New request for ${request.recipe.title} in ${req.body.location.city}.`,
      link:    `/requests/${request._id}`,
    };
    const userIds = nearbyProviders.map(p => p.user._id);
    await User.updateMany({ _id: { $in: userIds } }, { $push: { notifications: notif } });
  }

  res.status(201).json({ success: true, data: request, notifiedProviders: nearbyProviders.length });
});

// GET /api/providers/requests/mine  — user's own requests
exports.getMyRequests = asyncHandler(async (req, res) => {
  const requests = await RecipeRequest.find({ user: req.user.id })
    .populate('recipe', 'title coverImage cuisine')
    .populate('responses.provider', 'name avatar type')
    .sort('-createdAt');
  res.status(200).json({ success: true, count: requests.length, data: requests });
});

// GET /api/providers/requests/incoming  — provider sees open requests in their city
exports.getIncomingRequests = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user.id });
  if (!provider) return res.status(404).json({ success: false, message: 'Provider profile not found.' });

  const requests = await RecipeRequest.find({
    recipe:  { $in: provider.servedRecipes },
    status:  'open',
    isPublic: true,
    'location.city': { $regex: provider.location.city, $options: 'i' },
  })
    .populate('recipe', 'title coverImage cuisine')
    .populate('user',   'name username avatar')
    .sort('-createdAt');

  res.status(200).json({ success: true, count: requests.length, data: requests });
});

// POST /api/providers/requests/:id/respond  — provider responds
exports.respondToRequest = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user.id });
  if (!provider) return res.status(404).json({ success: false, message: 'Provider profile not found.' });

  const request = await RecipeRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ success: false, message: 'Request not found.' });
  if (request.status !== 'open') return res.status(400).json({ success: false, message: 'Request is no longer open.' });

  // Check if already responded
  const alreadyResponded = request.responses.some(r => r.provider.toString() === provider._id.toString());
  if (alreadyResponded) return res.status(400).json({ success: false, message: 'You have already responded.' });

  const { message, price, availableDate } = req.body;
  request.responses.push({ provider: provider._id, message, price, availableDate });
  request.status = 'inProgress';
  await request.save();

  // Notify the requesting user
  await User.findByIdAndUpdate(request.user, {
    $push: {
      notifications: {
        type:    'comment', // reusing — in production add 'requestResponse'
        message: `${provider.name} responded to your request for the recipe.`,
        link:    `/requests/${request._id}`,
      },
    },
  });

  res.status(200).json({ success: true, message: 'Response sent.' });
});

// PUT /api/providers/requests/:id/accept/:responseId  — user accepts a response
exports.acceptResponse = asyncHandler(async (req, res) => {
  const request = await RecipeRequest.findOne({ _id: req.params.id, user: req.user.id });
  if (!request) return res.status(404).json({ success: false, message: 'Request not found.' });

  const response = request.responses.id(req.params.responseId);
  if (!response) return res.status(404).json({ success: false, message: 'Response not found.' });

  response.status          = 'accepted';
  request.acceptedResponse = response._id;
  request.status           = 'fulfilled';

  // Decline all other responses
  request.responses.forEach(r => {
    if (r._id.toString() !== req.params.responseId) r.status = 'declined';
  });

  await request.save();
  res.status(200).json({ success: true, message: 'Response accepted. Request fulfilled.' });
});

// DELETE /api/providers/requests/:id  — user cancels their request
exports.cancelRequest = asyncHandler(async (req, res) => {
  const request = await RecipeRequest.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id, status: { $in: ['open', 'inProgress'] } },
    { status: 'cancelled' },
    { new: true }
  );
  if (!request) return res.status(404).json({ success: false, message: 'Request not found or already closed.' });
  res.status(200).json({ success: true, message: 'Request cancelled.' });
});
