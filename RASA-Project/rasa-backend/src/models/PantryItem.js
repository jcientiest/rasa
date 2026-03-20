const mongoose = require('mongoose');

const pantryItemSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // Ingredient info
    name:      { type: String, required: true, trim: true },
    category:  { type: String, enum: ['produce','protein','dairy','grain','spice','oil','other'], default: 'other' },
    quantity:  { type: Number, required: true, min: 0 },
    unit:      { type: String, required: true },

    // Stock thresholds
    lowStockThreshold: { type: Number, default: 0 },   // notify when qty falls below this
    preferredQty:      { type: Number, default: 0 },   // auto-add to shopping list when low

    // Expiry
    expiryDate:   { type: Date, default: null },
    expiryAlertDays: { type: Number, default: 3 },     // alert X days before expiry

    // Purchase tracking
    purchasePrice: { type: Number, default: 0 },
    lastRestocked: { type: Date, default: Date.now },

    // Flags
    isLow:     { type: Boolean, default: false },
    isExpired: { type: Boolean, default: false },
    notes:     { type: String, default: '' },
  },
  { timestamps: true }
);

// Compound index: one item per ingredient name per user
pantryItemSchema.index({ user: 1, name: 1 }, { unique: true });
pantryItemSchema.index({ user: 1, expiryDate: 1 });
pantryItemSchema.index({ user: 1, isLow: 1 });

// Auto-flag isLow before save
pantryItemSchema.pre('save', function (next) {
  if (this.lowStockThreshold > 0) {
    this.isLow = this.quantity <= this.lowStockThreshold;
  }
  if (this.expiryDate) {
    this.isExpired = new Date(this.expiryDate) < new Date();
  }
  next();
});

module.exports = mongoose.model('PantryItem', pantryItemSchema);
