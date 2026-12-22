// =====================================================
// FoodiGo — models/Favorite.js
// =====================================================

const mongoose = require('mongoose');

const favoriteSchema = new mongoose.Schema(
  {
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

favoriteSchema.index({ client: 1, restaurant: 1 }, { unique: true });

module.exports = mongoose.model('Favorite', favoriteSchema);
