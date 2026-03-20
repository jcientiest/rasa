const mongoose = require('mongoose');

// Individual provider response to a request
const responseSchema = new mongoose.Schema({
  provider:   { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true },
  message:    { type: String, required: true, maxlength: 500 },
  price:      { type: Number, default: null },
  availableDate: { type: Date, default: null },
  status:     { type: String, enum: ['pending','accepted','declined'], default: 'pending' },
  createdAt:  { type: Date, default: Date.now },
}, { _id: true });

const recipeRequestSchema = new mongoose.Schema(
  {
    user:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    recipe: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe', required: true },

    // Where the user wants it
    location: {
      city:    { type: String, required: true },
      country: { type: String, required: true },
      coordinates: {
        type:        { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], default: [0, 0] },
      },
    },

    // What they want
    serviceType:  { type: String, enum: ['delivery','dineIn','takeaway','virtual','mealKit'], required: true },
    servings:     { type: Number, default: 2 },
    spiceLevel:   { type: String, enum: ['mild','medium','spicy'], default: 'medium' },
    dietaryNotes: { type: String, maxlength: 300, default: '' },
    budget:       { type: Number, default: null }, // max budget in INR

    // Status machine
    status: {
      type: String,
      enum: ['open','inProgress','fulfilled','cancelled','expired'],
      default: 'open',
    },

    // Provider responses
    responses:       [responseSchema],
    acceptedResponse:{ type: mongoose.Schema.Types.ObjectId, default: null },

    // Auto-expire after 7 days if unfulfilled
    expiresAt: { type: Date, default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
    isPublic:  { type: Boolean, default: true }, // visible to providers in area
  },
  { timestamps: true }
);

recipeRequestSchema.index({ 'location.coordinates': '2dsphere' });
recipeRequestSchema.index({ recipe: 1, status: 1 });
recipeRequestSchema.index({ user: 1, status: 1 });
recipeRequestSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index

module.exports = mongoose.model('RecipeRequest', recipeRequestSchema);
