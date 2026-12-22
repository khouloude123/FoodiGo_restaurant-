// =====================================================
// FoodiGo — models/Category.js
// =====================================================

const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

categorySchema.index({ restaurant: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Category', categorySchema);
