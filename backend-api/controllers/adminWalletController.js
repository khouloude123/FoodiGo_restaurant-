const Wallet = require('../models/Wallet');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/v1/admin/wallets
const getAllWallets = asyncHandler(async (req, res) => {
  const wallets = await Wallet.find()
    .populate({ path: 'restaurant', select: 'name' })
    .sort({ balance: -1 });
  res.status(200).json({ success: true, data: { wallets } });
});

module.exports = { getAllWallets };
