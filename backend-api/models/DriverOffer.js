const mongoose = require('mongoose');
const { DRIVER_OFFER_STATUS } = require('../utils/constants');

const driverOfferSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(DRIVER_OFFER_STATUS),
      required: true,
      default: DRIVER_OFFER_STATUS.OFFERED,
    },
    round: { type: Number, required: true, min: 1 },
    distanceMeters: { type: Number, min: 0 },
    offeredAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    respondedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

driverOfferSchema.index({ order: 1, round: 1, status: 1 });

module.exports = mongoose.model('DriverOffer', driverOfferSchema);
