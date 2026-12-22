const Restaurant = require('../models/Restaurant');
const Order = require('../models/Order');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const { ORDER_STATUS } = require('../utils/constants');

const getOwnerStats = asyncHandler(async (req, res) => {
  const myRestaurants = await Restaurant.find({ owner: req.user._id })
    .select('name slug status isOpen')
    .sort({ createdAt: 1 });

  if (myRestaurants.length === 0) {
    return res.status(200).json({
      success: true,
      data: {
        restaurants: [],
        currentRestaurant: null,
        counts: { ordersToday: 0, pending: 0, preparing: 0, ready: 0, activeOrders: 0, availableProducts: 0 },
        revenue: { today: 0, total: 0 },
        topProducts: [],
        recentOrders: [],
      },
    });
  }

  const currentId = req.query.restaurantId || String(myRestaurants[0]._id);
  const currentRestaurant = myRestaurants.find((r) => String(r._id) === currentId);
  if (!currentRestaurant) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Restaurant introuvable ou non autorise' },
    });
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [
    ordersToday,
    pending,
    accepted,
    preparing,
    ready,
    revenueTodayAgg,
    revenueTotalAgg,
    recentOrders,
    topProductsAgg,
    productCount,
  ] = await Promise.all([
    Order.countDocuments({ restaurant: currentId, createdAt: { $gte: startOfDay } }),
    Order.countDocuments({ restaurant: currentId, status: ORDER_STATUS.PENDING }),
    Order.countDocuments({ restaurant: currentId, status: ORDER_STATUS.ACCEPTED }),
    Order.countDocuments({ restaurant: currentId, status: ORDER_STATUS.PREPARING }),
    Order.countDocuments({ restaurant: currentId, status: ORDER_STATUS.READY }),
    Order.aggregate([
      { $match: { restaurant: currentRestaurant._id, status: ORDER_STATUS.DELIVERED, createdAt: { $gte: startOfDay } } },
      { $group: { _id: null, total: { $sum: '$total' } } },
    ]),
    Order.aggregate([
      { $match: { restaurant: currentRestaurant._id, status: ORDER_STATUS.DELIVERED } },
      { $group: { _id: null, total: { $sum: '$total' } } },
    ]),
    Order.find({
      restaurant: currentId,
      status: { $in: [ORDER_STATUS.PENDING, ORDER_STATUS.ACCEPTED, ORDER_STATUS.PREPARING, ORDER_STATUS.READY] },
    })
      .populate('client', 'firstName lastName phone')
      .sort({ createdAt: -1 })
      .limit(10),
    Order.aggregate([
      { $match: { restaurant: currentRestaurant._id, status: ORDER_STATUS.DELIVERED } },
      { $unwind: '$items' },
      { $group: { _id: '$items.product', name: { $first: '$items.name' }, total: { $sum: '$items.quantity' } } },
      { $sort: { total: -1 } },
      { $limit: 5 },
    ]),
    Product.countDocuments({ restaurant: currentId, isAvailable: true }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      restaurants: myRestaurants,
      currentRestaurant,
      counts: {
        ordersToday, pending, accepted, preparing, ready,
        activeOrders: pending + accepted + preparing + ready,
        availableProducts: productCount,
      },
      revenue: {
        today: revenueTodayAgg[0]?.total || 0,
        total: revenueTotalAgg[0]?.total || 0,
      },
      topProducts: topProductsAgg,
      recentOrders,
    },
  });
});

module.exports = { getOwnerStats };
