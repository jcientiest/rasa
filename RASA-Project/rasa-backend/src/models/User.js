const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    // ── Identity ──
    name:        { type: String, required: true, trim: true, maxlength: 60 },
    username:    { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 30 },
    email:       { type: String, required: true, unique: true, lowercase: true },
    password:    { type: String, required: true, minlength: 6, select: false },
    avatar:      { type: String, default: '' },
    bio:         { type: String, maxlength: 200, default: '' },
    country:     { type: String, default: '' },
    role:        { type: String, enum: ['user', 'chef', 'admin'], default: 'user' },

    // ── Chef verification ──
    isVerifiedChef:     { type: Boolean, default: false },
    chefVerifyStatus:   { type: String, enum: ['none','pending','approved','rejected'], default: 'none' },

    // ── Social ──
    followers:   [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    following:   [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    savedRecipes:[{ type: mongoose.Schema.Types.ObjectId, ref: 'Recipe' }],

    // ── Dietary preferences ──
    preferences: {
      dietType:    { type: String, enum: ['none','vegetarian','vegan','keto','paleo','glutenFree'], default: 'none' },
      allergies:   [{ type: String }],
      spiceLevel:  { type: String, enum: ['mild','medium','spicy'], default: 'medium' },
      cuisines:    [{ type: String }],
    },

    // ── Health goals (for diet planner) ──
    healthGoals: {
      dailyCalories: { type: Number, default: 2000 },
      proteinTarget: { type: Number, default: 50 },   // grams
      carbTarget:    { type: Number, default: 250 },
      fatTarget:     { type: Number, default: 65 },
      goal:          { type: String, enum: ['maintain','loseWeight','gainMuscle','eatHealthier'], default: 'maintain' },
    },

    // ── Notifications ──
    notifications: [
      {
        type:      { type: String, enum: ['lowStock','expiry','follow','like','comment','dietReminder','chefVerified'] },
        message:   String,
        isRead:    { type: Boolean, default: false },
        link:      String,
        createdAt: { type: Date, default: Date.now },
      }
    ],

    isActive:    { type: Boolean, default: true },
    lastSeen:    { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password
userSchema.methods.matchPassword = async function (entered) {
  return await bcrypt.compare(entered, this.password);
};

// Virtual follower/following counts
userSchema.virtual('followerCount').get(function () { return this.followers.length; });
userSchema.virtual('followingCount').get(function () { return this.following.length; });

module.exports = mongoose.model('User', userSchema);
