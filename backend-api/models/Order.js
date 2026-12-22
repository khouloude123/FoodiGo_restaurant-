// =====================================================
// FoodiGo — models/Order.js
// =====================================================

const mongoose = require('mongoose');
const {
  ORDER_STATUS,
  DRIVER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
} = require('../utils/constants');

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: Object.values(ORDER_STATUS), required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changedAt: { type: Date, default: Date.now },
    note: { type: String },
  },
  { _id: false }
);

const driverStatusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: Object.values(DRIVER_STATUS),
      required: true,
    },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changedAt: { type: Date, default: Date.now },
    note: { type: String },
  },
  { _id: false }
);

const dispatchHistorySchema = new mongoose.Schema(
  {
    event: {
      type: String,
      enum: ['no_drivers', 'retry_started'],
      required: true,
    },
    round: { type: Number, min: 0 },
    occurredAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', default: null },
    driverStatus: {
      type: String,
      enum: Object.values(DRIVER_STATUS),
      default: DRIVER_STATUS.AVAILABLE,
      index: true,
    },
    currentDriverOffer: {
      driver: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', default: null },
      offeredAt: { type: Date, default: null },
      expiresAt: { type: Date, default: null },
    },
    driverDispatchTriedDrivers: [
      { type: mongoose.Schema.Types.ObjectId, ref: 'Driver' },
    ],
    driverDispatchRound: { type: Number, default: 0, min: 0 },
    driverDispatchNextRetryAt: { type: Date, default: null },
    driverDispatchNoDriverNotifiedAt: { type: Date, default: null },
    driverDispatchHistory: { type: [dispatchHistorySchema], default: [] },
    driverStatusHistory: { type: [driverStatusHistorySchema], default: [] },
    items: { type: [orderItemSchema], required: true, validate: v => v.length > 0 },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, required: true, min: 0, default: 0 },
    total: { type: Number, required: true, min: 0 },
    deliveryAddress: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      zip: { type: String },
      phone: { type: String },
    },
    paymentMethod: {
      type: String,
      enum: Object.values(PAYMENT_METHOD),
      default: PAYMENT_METHOD.CASH_ON_DELIVERY,
    },
    paymentStatus: {
      type: String,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.PENDING,
    },
    paymentProvider: { type: String, enum: ['paymee', null], default: null },
    paymentProviderReference: { type: String, default: null },
    commissionRate: { type: Number, min: 0, max: 100 },
    platformCommission: { type: Number, min: 0 },
    restaurantEarnings: { type: Number, min: 0 },
    commissionSettledAt: { type: Date },
    status: {
      type: String,
      enum: Object.values(ORDER_STATUS),
      default: ORDER_STATUS.PENDING,
      index: true,
    },
    statusHistory: { type: [statusHistorySchema], default: [] },
    notes: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
