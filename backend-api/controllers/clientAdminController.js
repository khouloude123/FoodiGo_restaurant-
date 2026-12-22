// =====================================================
// FoodiGo — controllers/clientAdminController.js
// =====================================================

const User = require('../models/User');
const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { ROLES, USER_STATUS } = require('../utils/constants');

// GET /api/v1/admin/clients
// Query : ?search=&status=&page=1&limit=20
const getClients = asyncHandler(async (req, res) => {
  const { search, status, page = 1, limit = 20 } = req.query;

  const filter = { role: ROLES.CLIENT };
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { firstName: { $regex: search, $options: 'i' } },
      { lastName: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [clients, total] = await Promise.all([
    User.find(filter)
      .select('firstName lastName email phone status createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      clients,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / Number(limit)),
      },
    },
  });
});

// GET /api/v1/admin/clients/:id
// Retourne le client + son historique de commandes (10 dernieres) + stats
const getClientById = asyncHandler(async (req, res) => {
  const client = await User.findOne({
    _id: req.params.id,
    role: ROLES.CLIENT,
  }).select('firstName lastName email phone status addresses createdAt');

  if (!client) throw new ApiError(404, 'Client introuvable', 'NOT_FOUND');

  const [orders, ordersCount, totalSpentAgg] = await Promise.all([
    Order.find({ client: client._id })
      .populate('restaurant', 'name')
      .sort({ createdAt: -1 })
      .limit(10),
    Order.countDocuments({ client: client._id }),
    Order.aggregate([
      { $match: { client: client._id, status: 'delivered' } },
      { $group: { _id: null, total: { $sum: '$total' } } },
    ]),
  ]);

  res.status(200).json({
    success: true,
    data: {
      client,
      stats: {
        ordersCount,
        totalSpent: totalSpentAgg[0]?.total || 0,
      },
      recentOrders: orders,
    },
  });
});

// PATCH /api/v1/admin/clients/:id/status
// Body : { status: 'active' | 'blocked' }
const updateClientStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (![USER_STATUS.ACTIVE, USER_STATUS.BLOCKED].includes(status)) {
    throw new ApiError(400, 'Statut invalide (active ou blocked)', 'INVALID_STATUS');
  }

  const client = await User.findOne({
    _id: req.params.id,
    role: ROLES.CLIENT,
  });
  if (!client) throw new ApiError(404, 'Client introuvable', 'NOT_FOUND');

  client.status = status;
  await client.save();

  res.status(200).json({
    success: true,
    message: `Client ${status === USER_STATUS.BLOCKED ? 'bloque' : 'active'}`,
    data: { client: { _id: client._id, email: client.email, status: client.status } },
  });
});

module.exports = { getClients, getClientById, updateClientStatus };
