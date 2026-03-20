const PantryItem = require('../models/PantryItem');
const User       = require('../models/User');
const { asyncHandler } = require('../middleware/error');

// GET /api/pantry  — user's full pantry
exports.getPantry = asyncHandler(async (req, res) => {
  const { category, isLow, isExpired, search } = req.query;
  const query = { user: req.user.id };
  if (category)              query.category  = category;
  if (isLow === 'true')      query.isLow     = true;
  if (isExpired === 'true')  query.isExpired = true;
  if (search)  query.name = { $regex: search, $options: 'i' };

  const items = await PantryItem.find(query).sort('category name');
  const stats = {
    total:   await PantryItem.countDocuments({ user: req.user.id }),
    low:     await PantryItem.countDocuments({ user: req.user.id, isLow: true }),
    expired: await PantryItem.countDocuments({ user: req.user.id, isExpired: true }),
  };

  res.status(200).json({ success: true, stats, data: items });
});

// POST /api/pantry  — add item
exports.addItem = asyncHandler(async (req, res) => {
  req.body.user = req.user.id;
  const item = await PantryItem.create(req.body);
  res.status(201).json({ success: true, data: item });
});

// POST /api/pantry/bulk  — add multiple items at once
exports.bulkAdd = asyncHandler(async (req, res) => {
  const { items } = req.body; // array of pantry items
  if (!Array.isArray(items) || !items.length)
    return res.status(400).json({ success: false, message: 'Items array required.' });

  const withUser = items.map(i => ({ ...i, user: req.user.id }));
  // upsert by name — update if exists
  const ops = withUser.map(i => ({
    updateOne: {
      filter: { user: req.user.id, name: i.name },
      update: { $set: i },
      upsert: true,
    }
  }));
  await PantryItem.bulkWrite(ops);
  res.status(200).json({ success: true, message: `${items.length} items saved to pantry.` });
});

// PUT /api/pantry/:id  — update item
exports.updateItem = asyncHandler(async (req, res) => {
  const item = await PantryItem.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });
  res.status(200).json({ success: true, data: item });
});

// PUT /api/pantry/:id/restock  — add quantity
exports.restockItem = asyncHandler(async (req, res) => {
  const { quantity, purchasePrice } = req.body;
  const item = await PantryItem.findOne({ _id: req.params.id, user: req.user.id });
  if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });

  item.quantity     += Number(quantity);
  item.lastRestocked = new Date();
  if (purchasePrice) item.purchasePrice = purchasePrice;
  await item.save();

  res.status(200).json({ success: true, data: item });
});

// DELETE /api/pantry/:id
exports.deleteItem = asyncHandler(async (req, res) => {
  const item = await PantryItem.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });
  res.status(200).json({ success: true, message: 'Item removed from pantry.' });
});

// POST /api/pantry/deduct  — deduct ingredients after cooking (with confirmation)
exports.deductIngredients = asyncHandler(async (req, res) => {
  const { ingredients, confirmed = false } = req.body;
  // ingredients: [{ name, qty, unit }]

  const pantry   = await PantryItem.find({ user: req.user.id });
  const pantryMap = {};
  pantry.forEach(p => { pantryMap[p.name.toLowerCase()] = p; });

  const preview = ingredients.map(ing => {
    const item     = pantryMap[ing.name.toLowerCase()];
    const current  = item ? item.quantity : 0;
    const after    = Math.max(0, current - ing.qty);
    const willGoLow = item && item.lowStockThreshold > 0 && after <= item.lowStockThreshold;
    return {
      name: ing.name, unit: ing.unit,
      deduct: ing.qty, current, after,
      found: !!item,
      willGoLow,
      itemId: item ? item._id : null,
    };
  });

  // If not confirmed — return preview for user to confirm
  if (!confirmed) {
    return res.status(200).json({ success: true, preview, requiresConfirmation: true });
  }

  // Confirmed — apply deductions
  const notifications = [];
  for (const p of preview) {
    if (!p.itemId) continue;
    const item = pantryMap[p.name.toLowerCase()];
    item.quantity = p.after;
    await item.save();

    if (p.willGoLow) {
      notifications.push({
        type: 'lowStock',
        message: `${p.name} is running low (${p.after} ${p.unit} remaining).`,
        link: '/pantry',
      });
    }
  }

  // Push low-stock notifications to user
  if (notifications.length) {
    await User.findByIdAndUpdate(req.user.id, {
      $push: { notifications: { $each: notifications } }
    });
  }

  res.status(200).json({
    success: true,
    message: 'Pantry updated.',
    deducted: preview.filter(p => p.found).length,
    notifications: notifications.length,
  });
});

// GET /api/pantry/shopping-list  — items that are low or below preferredQty
exports.getShoppingList = asyncHandler(async (req, res) => {
  const items = await PantryItem.find({
    user: req.user.id,
    $or: [{ isLow: true }, { isExpired: true }],
  }).sort('category');

  const list = items.map(i => ({
    name:     i.name,
    category: i.category,
    current:  i.quantity,
    unit:     i.unit,
    toBuy:    Math.max(0, (i.preferredQty || i.lowStockThreshold * 3) - i.quantity),
    reason:   i.isExpired ? 'expired' : 'low stock',
  }));

  res.status(200).json({ success: true, count: list.length, data: list });
});

// GET /api/pantry/expiry-alerts  — items expiring soon
exports.getExpiryAlerts = asyncHandler(async (req, res) => {
  const days = Number(req.query.days) || 7;
  const threshold = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  const items = await PantryItem.find({
    user: req.user.id,
    expiryDate: { $lte: threshold, $gte: new Date() },
  }).sort('expiryDate');

  res.status(200).json({ success: true, count: items.length, data: items });
});
