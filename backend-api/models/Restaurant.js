// =====================================================
// FoodiGo — models/Restaurant.js
// =====================================================

const mongoose = require('mongoose');
const { RESTAURANT_STATUS } = require('../utils/constants');

const openingHourSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'],
      required: true,
    },
    open: { type: String, default: '09:00' },
    close: { type: String, default: '22:00' },
    isClosed: { type: Boolean, default: false },
  },
  { _id: false }
);

const restaurantSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, lowercase: true, trim: true },
    logo: { type: String, default: null },
    description: { type: String, trim: true },
    address: {
      street: { type: String, trim: true },
      city: { type: String, trim: true },
      zip: { type: String, trim: true },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number },
      },
    },
    phone: { type: String, trim: true },
    openingHours: { type: [openingHourSchema], default: [] },
    isOpen: { type: Boolean, default: false },
    status: {
      type: String,
      enum: Object.values(RESTAURANT_STATUS),
      default: RESTAURANT_STATUS.PENDING,
    },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    deliveryFee: { type: Number, default: 5 },
    openingHours: [{ day: String, isOpen: Boolean, openTime: String, closeTime: String }],
  },
  { timestamps: true }
);

// Slug automatique (Mongoose 8 : async sans `next`)
restaurantSchema.pre('save', async function () {
  if (this.isModified('name') || !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
});

module.exports = mongoose.model('Restaurant', restaurantSchema);

