const jwt  = require('jsonwebtoken');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/error');

// ── Generate JWT ──
const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

const sendToken = (user, statusCode, res) => {
  const token = signToken(user._id);
  user.password = undefined;
  res.status(statusCode).json({ success: true, token, data: { user } });
};

// POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const { name, username, email, password, country } = req.body;

  const user = await User.create({ name, username, email, password, country });
  sendToken(user, 201, res);
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ success: false, message: 'Email and password required.' });

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password)))
    return res.status(401).json({ success: false, message: 'Invalid credentials.' });

  user.lastSeen = new Date();
  await user.save({ validateBeforeSave: false });
  sendToken(user, 200, res);
});

// GET /api/auth/me
exports.getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
    .populate('following', 'name username avatar')
    .populate('followers', 'name username avatar');
  res.status(200).json({ success: true, data: { user } });
});

// PUT /api/auth/update-profile
exports.updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'bio', 'country', 'preferences', 'healthGoals'];
  const updates = {};
  allowed.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

  if (req.file) updates.avatar = req.file.path;

  const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true });
  res.status(200).json({ success: true, data: { user } });
});

// PUT /api/auth/change-password
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user.id).select('+password');

  if (!(await user.matchPassword(currentPassword)))
    return res.status(401).json({ success: false, message: 'Current password is incorrect.' });

  user.password = newPassword;
  await user.save();
  sendToken(user, 200, res);
});

// GET /api/auth/notifications
exports.getNotifications = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('notifications');
  const sorted = user.notifications.sort((a, b) => b.createdAt - a.createdAt).slice(0, 50);
  res.status(200).json({ success: true, data: sorted });
});

// PUT /api/auth/notifications/read
exports.markNotificationsRead = asyncHandler(async (req, res) => {
  await User.updateOne(
    { _id: req.user.id },
    { $set: { 'notifications.$[].isRead': true } }
  );
  res.status(200).json({ success: true, message: 'All notifications marked as read.' });
});
