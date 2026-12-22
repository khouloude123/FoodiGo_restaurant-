const Commission = require('../models/Commission');
const Restaurant = require('../models/Restaurant');
const Wallet = require('../models/Wallet');
const RechargeRequest = require('../models/RechargeRequest');
const asyncHandler = require('../utils/asyncHandler');

const getOwnerFinance = asyncHandler(async (req, res) => {
  const restaurants = await Restaurant.find({ owner: req.user._id }).select('_id name');
  const restaurantIds = restaurants.map((restaurant) => restaurant._id);
  const [commissions, wallets, rechargeRequests] = await Promise.all([
    Commission.find({ restaurant: { $in: restaurantIds } })
      .populate('order', 'orderNumber subtotal total paymentMethod paymentStatus')
      .populate('restaurant', 'name')
      .sort({ settledAt: -1 }),
    Wallet.find({ restaurant: { $in: restaurantIds } }).populate('restaurant', 'name'),
    RechargeRequest.find({ owner: req.user._id })
      .populate('restaurant', 'name')
      .populate('decidedBy', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(100),
  ]);
  const commissionTotal = commissions.reduce((sum, entry) => sum + entry.amount, 0);
  const earningsTotal = commissions.reduce((sum, entry) => sum + entry.restaurantEarnings, 0);
  const transactions = wallets.flatMap((wallet) => wallet.transactions.map((transaction) => ({
    ...transaction.toObject(),
    restaurantName: wallet.restaurant?.name || 'Restaurant',
  }))).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({
    success: true,
    data: { commissionTotal, earningsTotal, commissions, transactions, wallets, restaurants, rechargeRequests },
  });
});

module.exports = { getOwnerFinance };
