// =====================================================
// FoodiGo — models/Driver.js
// =====================================================

const mongoose = require('mongoose');
const { VEHICLE_TYPE, USER_STATUS } = require('../utils/constants');

const driverSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    cin: { type: String, required: true, unique: true, trim: true },
    address: { type: String, trim: true },
    vehicleType: {
      type: String,
      enum: Object.values(VEHICLE_TYPE),
      required: true,
    },
    vehicleInfo: {
      plate: { type: String, trim: true },
      model: { type: String, trim: true },
    },
    status: {
      type: String,
      enum: Object.values(USER_STATUS),
      default: USER_STATUS.ACTIVE,
    },
    isOnline: { type: Boolean, default: false },
    currentLocation: {
      lat: { type: Number },
      lng: { type: Number },
    },
    currentOfferOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    currentOfferExpiresAt: { type: Date, default: null },
    isAvailable: { type: Boolean, default: true },
    onlineSince: { type: Date, default: null },
    onlineSecondsToday: { type: Number, default: 0, min: 0 },
    onlineDate: { type: Date, default: Date.now },
    dismissedMissions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Order' }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Driver', driverSchema);
