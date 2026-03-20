const mongoose = require('mongoose');

const providerSchema = new mongoose.Schema(
  {
    user:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name:     { type: String, required: true, trim: true },
    type:     { type: String, enum: ['restaurant','homeChef','caterer','streetFood'], required: true },
    bio:      { type: String, maxlength: 500, default: '' },
    avatar:   { type: String, default: '' },

    // Location
    location: {
      address: { type: String, default: '' },
      city:    { type: String, required: true },
      state:   { type: String, default: '' },
      country: { type: String, required: true },
      coordinates: {
        type:        { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], default: [0, 0] }, // [lng, lat]
      },
    },

    // Recipes this provider can serve
    servedRecipes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Recipe' }],

    // Service options
    services: {
      dineIn:   { type: Boolean, default: false },
      takeaway: { type: Boolean, default: false },
      delivery: { type: Boolean, default: false },
      virtual:  { type: Boolean, default: false }, // virtual cooking class
      mealKit:  { type: Boolean, default: false }, // ship ingredient kit
    },

    // Delivery radius in km
    deliveryRadiusKm: { type: Number, default: 10 },

    // Ratings
    ratingsAvg:   { type: Number, default: 0 },
    ratingsCount: { type: Number, default: 0 },

    cuisines:    [{ type: String }],
    isVerified:  { type: Boolean, default: false },
    isActive:    { type: Boolean, default: true },
    contactEmail:{ type: String, default: '' },
    contactPhone:{ type: String, default: '' },
    website:     { type: String, default: '' },
  },
  { timestamps: true }
);

// Geospatial index for location-based queries
providerSchema.index({ 'location.coordinates': '2dsphere' });
providerSchema.index({ 'location.city': 1, 'location.country': 1 });
providerSchema.index({ servedRecipes: 1 });

module.exports = mongoose.model('Provider', providerSchema);
