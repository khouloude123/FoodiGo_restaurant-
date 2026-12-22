// =====================================================
// FoodiGo — controllers/statsController.js
// Stats enrichies pour le Dashboard Admin
// =====================================================

const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Order = require('../models/Order');
const Driver = require('../models/Driver');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES, ORDER_STATUS } = require('../utils/constants');

// GET /api/v1/admin/stats
const getAdminStats = asyncHandler(async (req, res) => {
  // --- 1. Stats globales de base ---
  const [
    clientsCount,
    restaurantsCount,
    driversCount,
    ordersCount,
    revenueAgg,
    recentOrders,
    pendingRestaurants,
    activeRestaurants,
  ] = await Promise.all([
    User.countDocuments({ role: ROLES.CLIENT }),
    Restaurant.countDocuments(),
    Driver.countDocuments(),
    Order.countDocuments(),
    Order.aggregate([
      { $match: { status: ORDER_STATUS.DELIVERED } },
      { $group: { _id: null, total: { $sum: '$total' } } },
    ]),
    Order.find()
      .populate('client', 'firstName lastName email')
      .populate('restaurant', 'name')
      .sort({ createdAt: -1 })
      .limit(5),
    Restaurant.countDocuments({ status: 'pending' }),
    Restaurant.countDocuments({ status: 'active' }),
  ]);

  const revenue = revenueAgg[0]?.total || 0;

  // --- 2. Graphique : 7 derniers jours ---
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const dailyStats = await Order.aggregate([
    { $match: { createdAt: { $gte: sevenDaysAgo } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        orders: { $sum: 1 },
        revenue: {
          $sum: {
            $cond: [{ $eq: ["$status", ORDER_STATUS.DELIVERED] }, "$total", 0]
          }
        }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  // Remplir les jours manquants (pour que le graphique ait toujours 7 jours)
  const chart7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const found = dailyStats.find(s => s._id === dateStr);
    chart7Days.push({
      date: dateStr,
      orders: found ? found.orders : 0,
      revenue: found ? found.revenue : 0
    });
  }

  // --- 3. Top 5 Restaurants (par commandes) ---
  const topRestaurants = await Order.aggregate([
    { $group: { _id: '$restaurant', orderCount: { $sum: 1 } } },
    { $sort: { orderCount: -1 } },
    { $limit: 5 },
    {
      $lookup: {
        from: 'restaurants',
        localField: '_id',
        foreignField: '_id',
        as: 'restaurantInfo'
      }
    },
    { $unwind: '$restaurantInfo' },
    {
      $project: {
        _id: 1,
        orderCount: 1,
        name: '$restaurantInfo.name',
      }
    }
  ]);

  // --- 4. Répartition par statut ---
  const statusCounts = await Order.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);
  
  const ordersByStatus = {};
  Object.values(ORDER_STATUS).forEach(s => { ordersByStatus[s] = 0; });
  statusCounts.forEach(s => { ordersByStatus[s._id] = s.count; });

  // --- Réponse ---
  res.status(200).json({
    success: true,
    data: {
      counts: {
        clients: clientsCount,
        restaurants: restaurantsCount,
        drivers: driversCount,
        orders: ordersCount,
        activeRestaurants,
        pendingRestaurants,
      },
      revenue,
      recentOrders,
      charts: {
        last7Days: chart7Days,
        topRestaurants,
        ordersByStatus
      }
    },
  });
});

module.exports = { getAdminStats };
