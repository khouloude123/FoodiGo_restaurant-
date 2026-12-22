const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
  provider: { type: String, enum: ['paymee'], required: true },
  providerToken: { type: String, unique: true, sparse: true },
  paymentUrl: { type: String },
  amount: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['processing', 'pending', 'paid', 'failed'], default: 'processing', index: true },
  verifiedAt: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
