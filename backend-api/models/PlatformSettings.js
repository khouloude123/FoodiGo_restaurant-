const mongoose = require('mongoose');

const platformSettingsSchema = new mongoose.Schema({
  key: { type: String, default: 'platform', unique: true },
  platformName: { type: String, default: 'FoodiGo', trim: true },
  supportEmail: { type: String, default: '', trim: true },
  commissionRate: { type: Number, default: 0, min: 0, max: 100 },
}, { timestamps: true });

module.exports = mongoose.model('PlatformSettings', platformSettingsSchema);
