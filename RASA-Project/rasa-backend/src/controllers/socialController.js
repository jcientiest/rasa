const User    = require('../models/User');
const Post    = require('../models/Post');
const Comment = require('../models/Comment');
const { asyncHandler } = require('../middleware/error');

// ─────────────────────────────────────────────
// FOLLOW SYSTEM
// ─────────────────────────────────────────────

// POST /api/social/follow/:userId
exports.toggleFollow = asyncHandler(async (req, res) => {
  if (req.params.userId === req.user.id)
    return res.status(400).json({ success: false, message: 'You cannot follow yourself.' });

  const target = await User.findById(req.params.userId);
  if (!target) return res.status(404).json({ success: false, message: 'User not found.' });

  const isFollowing = target.followers.includes(req.user.id);

  if (isFollowing) {
    await User.findByIdAndUpdate(req.params.userId, { $pull:     { followers: req.user.id } });
    await User.findByIdAndUpdate(req.user.id,        { $pull:     { following: req.params.userId } });
  } else {
    await User.findByIdAndUpdate(req.params.userId, { $addToSet: { followers: req.user.id } });
    await User.findByIdAndUpdate(req.user.id,        { $addToSet: { following: req.params.userId } });

    // Notify target
    await User.findByIdAndUpdate(req.params.userId, {
      $push: { notifications: { type: 'follow', message: `${req.user.name} started following you.`, link: `/profile/${req.user.username}` } }
    });
  }

  const updated = await User.findById(req.params.userId).select('followers');
  res.status(200).json({ success: true, following: !isFollowing, followerCount: updated.followers.length });
});

// GET /api/social/followers/:userId
exports.getFollowers = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId).populate('followers', 'name username avatar isVerifiedChef');
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  res.status(200).json({ success: true, count: user.followers.length, data: user.followers });
});

// GET /api/social/following/:userId
exports.getFollowing = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId).populate('following', 'name username avatar isVerifiedChef');
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  res.status(200).json({ success: true, count: user.following.length, data: user.following });
});

// ─────────────────────────────────────────────
// FEED
// ─────────────────────────────────────────────

// GET /api/social/feed  — posts from people user follows
exports.getFeed = asyncHandler(async (req, res) => {
  const { page = 1, limit = 15, type } = req.query;
  const user = await User.findById(req.user.id).select('following');

  const query = {
    author: { $in: [...user.following, req.user.id] },
    isArchived: false,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
  };
  if (type) query.type = type;

  const skip  = (Number(page) - 1) * Number(limit);
  const total = await Post.countDocuments(query);
  const posts = await Post.find(query)
    .populate('author',       'name username avatar isVerifiedChef')
    .populate('linkedRecipe', 'title coverImage cuisine')
    .sort('-createdAt')
    .skip(skip)
    .limit(Number(limit));

  res.status(200).json({ success: true, total, page: Number(page), data: posts });
});

// GET /api/social/explore  — trending posts for non-followers
exports.getExplore = asyncHandler(async (req, res) => {
  const { page = 1, limit = 15 } = req.query;
  const skip  = (Number(page) - 1) * Number(limit);

  const posts = await Post.find({ isArchived: false, type: { $ne: 'story' } })
    .populate('author',       'name username avatar isVerifiedChef')
    .populate('linkedRecipe', 'title coverImage cuisine')
    .sort({ viewCount: -1, createdAt: -1 })
    .skip(skip)
    .limit(Number(limit));

  res.status(200).json({ success: true, data: posts });
});

// ─────────────────────────────────────────────
// POSTS
// ─────────────────────────────────────────────

// POST /api/social/posts
exports.createPost = asyncHandler(async (req, res) => {
  const { caption, type, linkedRecipe, tags } = req.body;
  const images = req.files ? req.files.map(f => f.path) : [];

  const post = await Post.create({
    author: req.user.id, caption, type: type || 'post',
    images, linkedRecipe: linkedRecipe || null, tags: tags || [],
  });

  await post.populate('author', 'name username avatar');
  res.status(201).json({ success: true, data: post });
});

// GET /api/social/posts/:id
exports.getPost = asyncHandler(async (req, res) => {
  const post = await Post.findByIdAndUpdate(
    req.params.id,
    { $inc: { viewCount: 1 } },
    { new: true }
  ).populate('author', 'name username avatar isVerifiedChef')
   .populate('linkedRecipe', 'title coverImage cuisine');

  if (!post) return res.status(404).json({ success: false, message: 'Post not found.' });
  res.status(200).json({ success: true, data: post });
});

// DELETE /api/social/posts/:id
exports.deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: 'Post not found.' });
  if (post.author.toString() !== req.user.id && req.user.role !== 'admin')
    return res.status(403).json({ success: false, message: 'Not authorized.' });
  await post.deleteOne();
  res.status(200).json({ success: true, message: 'Post deleted.' });
});

// POST /api/social/posts/:id/like
exports.togglePostLike = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: 'Post not found.' });

  const liked = post.likes.includes(req.user.id);
  await Post.findByIdAndUpdate(req.params.id, liked
    ? { $pull: { likes: req.user.id } }
    : { $addToSet: { likes: req.user.id } }
  );

  // Notify post author if liked (not self)
  if (!liked && post.author.toString() !== req.user.id) {
    await User.findByIdAndUpdate(post.author, {
      $push: { notifications: { type: 'like', message: `${req.user.name} liked your post.`, link: `/posts/${post._id}` } }
    });
  }

  res.status(200).json({ success: true, liked: !liked, likeCount: post.likes.length + (liked ? -1 : 1) });
});

// GET /api/social/profile/:username  — user's public posts
exports.getUserPosts = asyncHandler(async (req, res) => {
  const user = await User.findOne({ username: req.params.username }).select('_id');
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

  const posts = await Post.find({ author: user._id, isArchived: false, type: { $ne: 'story' } })
    .populate('linkedRecipe', 'title coverImage')
    .sort('-createdAt')
    .limit(30);

  res.status(200).json({ success: true, count: posts.length, data: posts });
});

// ─────────────────────────────────────────────
// COMMENTS (shared for posts and recipes)
// ─────────────────────────────────────────────

// POST /api/social/comments
exports.addComment = asyncHandler(async (req, res) => {
  const { content, refType, refId, parentComment } = req.body;
  const comment = await Comment.create({
    author: req.user.id, content, refType, refId,
    parentComment: parentComment || null,
  });

  // Push comment to parent doc
  const Model = refType === 'Recipe' ? require('../models/Recipe') : Post;
  await Model.findByIdAndUpdate(refId, { $push: { comments: comment._id } });

  // Notify owner
  const doc = await Model.findById(refId).select('author');
  if (doc && doc.author.toString() !== req.user.id) {
    await User.findByIdAndUpdate(doc.author, {
      $push: { notifications: { type: 'comment', message: `${req.user.name} commented on your ${refType.toLowerCase()}.`, link: `/${refType.toLowerCase()}s/${refId}` } }
    });
  }

  await comment.populate('author', 'name username avatar');
  res.status(201).json({ success: true, data: comment });
});

// GET /api/social/comments/:refType/:refId
exports.getComments = asyncHandler(async (req, res) => {
  const { refType, refId } = req.params;
  const { page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const comments = await Comment.find({ refType, refId, parentComment: null })
    .populate('author', 'name username avatar')
    .sort('-createdAt')
    .skip(skip)
    .limit(Number(limit));

  // Fetch replies for each comment
  const withReplies = await Promise.all(comments.map(async c => {
    const replies = await Comment.find({ parentComment: c._id })
      .populate('author', 'name username avatar')
      .sort('createdAt');
    return { ...c.toObject(), replies };
  }));

  res.status(200).json({ success: true, data: withReplies });
});

// DELETE /api/social/comments/:id
exports.deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) return res.status(404).json({ success: false, message: 'Comment not found.' });
  if (comment.author.toString() !== req.user.id && req.user.role !== 'admin')
    return res.status(403).json({ success: false, message: 'Not authorized.' });
  await comment.deleteOne();
  res.status(200).json({ success: true, message: 'Comment deleted.' });
});
