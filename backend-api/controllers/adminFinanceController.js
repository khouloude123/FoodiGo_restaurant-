const Order = require('../models/Order');
const Commission = require('../models/Commission');
const Wallet = require('../models/Wallet');
const PlatformSettings = require('../models/PlatformSettings');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

const getAdminPayments = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 25 } = req.query;
  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 25));
  const filter = {};
  if (status && ['pending', 'paid', 'failed', 'refunded'].includes(status)) filter.paymentStatus = status;

  const [orders, total, totals] = await Promise.all([
    Order.find(filter)
      .populate('client', 'firstName lastName email')
      .populate('restaurant', 'name')
      .sort({ createdAt: -1 })
      .skip((pageNumber - 1) * pageSize)
      .limit(pageSize),
    Order.countDocuments(filter),
    Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: '$paymentMethod', amount: { $sum: '$total' }, count: { $sum: 1 } } },
    ]),
  ]);
  res.json({ success: true, data: { orders, totals, pagination: { total, page: pageNumber, limit: pageSize, pages: Math.ceil(total / pageSize) } } });
});

const getAdminCommissions = asyncHandler(async (req, res) => {
  const { page = 1, limit = 25 } = req.query;
  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 25));
  const [commissions, total, summary] = await Promise.all([
    Commission.find()
      .populate('order', 'orderNumber total paymentMethod paymentStatus status')
      .populate('restaurant', 'name')
      .sort({ settledAt: -1 })
      .skip((pageNumber - 1) * pageSize)
      .limit(pageSize),
    Commission.countDocuments(),
    Commission.aggregate([{ $group: { _id: null, totalCommission: { $sum: '$amount' }, restaurantEarnings: { $sum: '$restaurantEarnings' }, settledOrders: { $sum: 1 } } }]),
  ]);
  res.json({ success: true, data: { commissions, summary: summary[0] || { totalCommission: 0, restaurantEarnings: 0, settledOrders: 0 }, pagination: { total, page: pageNumber, limit: pageSize, pages: Math.ceil(total / pageSize) } } });
});

const getAdminTransactions = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const [result] = await Wallet.aggregate([
    { $unwind: '$transactions' },
    { $sort: { 'transactions.createdAt': -1 } },
    {
      $facet: {
        transactions: [
          { $skip: (page - 1) * limit },
          { $limit: limit },
          { $lookup: { from: 'restaurants', localField: 'restaurant', foreignField: '_id', as: 'restaurant' } },
          { $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true } },
          {
            $project: {
              _id: '$transactions._id',
              type: '$transactions.type',
              amount: '$transactions.amount',
              description: '$transactions.description',
              orderId: '$transactions.orderId',
              status: '$transactions.status',
              createdAt: '$transactions.createdAt',
              restaurantName: { $ifNull: ['$restaurant.name', 'Restaurant supprimé'] },
            },
          },
        ],
        total: [{ $count: 'count' }],
      },
    },
  ]);
  const total = result?.total[0]?.count || 0;
  res.json({
    success: true,
    data: {
      transactions: result?.transactions || [],
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    },
  });
});

const getPlatformSettings = asyncHandler(async (req, res) => {
  const settings = await PlatformSettings.findOneAndUpdate(
    { key: 'platform' },
    { $setOnInsert: { key: 'platform' } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.json({ success: true, data: { settings } });
});

const updatePlatformSettings = asyncHandler(async (req, res) => {
  const { platformName, supportEmail, commissionRate } = req.body;
  if (platformName !== undefined && (typeof platformName !== 'string' || !platformName.trim())) {
    throw new ApiError(400, 'Nom de plateforme invalide', 'INVALID_PLATFORM_NAME');
  }
  if (supportEmail !== undefined && (typeof supportEmail !== 'string' || (supportEmail && !/^\S+@\S+\.\S+$/.test(supportEmail)))) {
    throw new ApiError(400, 'Email de support invalide', 'INVALID_SUPPORT_EMAIL');
  }
  if (commissionRate !== undefined && (!Number.isFinite(Number(commissionRate)) || Number(commissionRate) < 0 || Number(commissionRate) > 100)) {
    throw new ApiError(400, 'La commission doit etre comprise entre 0 et 100 %', 'INVALID_COMMISSION_RATE');
  }

  const updates = {};
  if (platformName !== undefined) updates.platformName = platformName.trim();
  if (supportEmail !== undefined) updates.supportEmail = supportEmail.trim();
  if (commissionRate !== undefined) updates.commissionRate = Number(commissionRate);
  const settings = await PlatformSettings.findOneAndUpdate(
    { key: 'platform' },
    { $set: updates, $setOnInsert: { key: 'platform' } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ success: true, message: 'Parametres mis a jour', data: { settings } });
});

module.exports = { getAdminPayments, getAdminCommissions, getAdminTransactions, getPlatformSettings, updatePlatformSettings };
