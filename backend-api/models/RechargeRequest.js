const mongoose = require('mongoose');

const rechargeRequestSchema = new mongoose.Schema({
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  amount: { type: Number, required: true, min: 0.001 },
  note: { type: String, trim: true, maxlength: 300, default: '' },
  status: { type: String, enum: ['pending', 'processing', 'approved', 'rejected'], default: 'pending', index: true },
  paymentReference: { type: String, trim: true, maxlength: 120 },
  paymentVerifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  paymentVerifiedAt: { type: Date },
  decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  decidedAt: { type: Date },
  rejectionReason: { type: String, trim: true, maxlength: 500 },
}, { timestamps: true });

module.exports = mongoose.model('RechargeRequest', rechargeRequestSchema);
