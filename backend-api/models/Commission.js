const mongoose = require('mongoose');

const commissionSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  grossSubtotal: { type: Number, required: true, min: 0 },
  rate: { type: Number, required: true, min: 0, max: 100 },
  amount: { type: Number, required: true, min: 0 },
  restaurantEarnings: { type: Number, required: true, min: 0 },
  settledAt: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('Commission', commissionSchema);
