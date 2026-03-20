const User   = require('../models/User');
const { asyncHandler } = require('../middleware/error');

// POST /api/chef/apply  — user applies for chef verification
exports.applyForVerification = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);

  if (user.isVerifiedChef)
    return res.status(400).json({ success: false, message: 'You are already a verified chef.' });
  if (user.chefVerifyStatus === 'pending')
    return res.status(400).json({ success: false, message: 'Your application is already under review.' });

  const { specialties, experience, certifications, bio } = req.body;

  // Store application details in a ChefApplication doc (lightweight — stored in user for MVP)
  user.chefVerifyStatus = 'pending';
  if (bio) user.bio = bio;

  // Store extra fields in a temp field (in production use separate ChefApplication model)
  user._chefApplication = { specialties, experience, certifications, appliedAt: new Date() };

  await user.save({ validateBeforeSave: false });

  // Notify all admins
  await User.updateMany(
    { role: 'admin' },
    {
      $push: {
        notifications: {
          type:    'chefVerified',
          message: `${user.name} (@${user.username}) applied for chef verification.`,
          link:    `/admin/chef-applications/${user._id}`,
        },
      },
    }
  );

  res.status(200).json({ success: true, message: 'Application submitted. We will review within 3–5 days.' });
});

// GET /api/chef/applications  — admin: list pending applications
exports.getApplications = asyncHandler(async (req, res) => {
  const { status = 'pending' } = req.query;
  const users = await User.find({ chefVerifyStatus: status })
    .select('name username email avatar bio country chefVerifyStatus createdAt')
    .sort('-createdAt');
  res.status(200).json({ success: true, count: users.length, data: users });
});

// PUT /api/chef/applications/:userId/approve  — admin: approve
exports.approveChef = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

  user.isVerifiedChef    = true;
  user.chefVerifyStatus  = 'approved';
  user.role              = 'chef';

  // Notify user
  user.notifications.push({
    type:    'chefVerified',
    message: 'Congratulations! Your chef verification has been approved. You now have a verified badge.',
    link:    '/profile',
  });

  await user.save({ validateBeforeSave: false });
  res.status(200).json({ success: true, message: `${user.name} is now a verified chef.` });
});

// PUT /api/chef/applications/:userId/reject  — admin: reject with reason
exports.rejectChef = asyncHandler(async (req, res) => {
  const { reason = 'Application did not meet our requirements.' } = req.body;
  const user = await User.findById(req.params.userId);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

  user.chefVerifyStatus = 'rejected';

  user.notifications.push({
    type:    'chefVerified',
    message: `Your chef verification was not approved. Reason: ${reason}`,
    link:    '/profile',
  });

  await user.save({ validateBeforeSave: false });
  res.status(200).json({ success: true, message: 'Application rejected.' });
});

// GET /api/chef/status  — user checks own status
exports.getMyStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('isVerifiedChef chefVerifyStatus role');
  res.status(200).json({ success: true, data: user });
});

// GET /api/chef/verified  — public list of verified chefs
exports.getVerifiedChefs = asyncHandler(async (req, res) => {
  const { cuisine, country, page = 1, limit = 20 } = req.query;
  const query = { isVerifiedChef: true, isActive: true };
  if (country) query.country = { $regex: country, $options: 'i' };

  const skip  = (Number(page) - 1) * Number(limit);
  const total = await User.countDocuments(query);
  const chefs = await User.find(query)
    .select('name username avatar bio country followers preferences')
    .sort('-followers')
    .skip(skip)
    .limit(Number(limit));

  res.status(200).json({ success: true, total, data: chefs });
});
