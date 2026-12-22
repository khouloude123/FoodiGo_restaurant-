// =====================================================
// FoodiGo — controllers/orderController.js
// =====================================================

const Order = require('../models/Order');
const Product = require('../models/Product');
const Restaurant = require('../models/Restaurant');
const Payment = require('../models/Payment');
const Driver = require('../models/Driver');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const generateOrderNumber = require('../utils/orderNumber');
const { notifyOrderEvent } = require('../services/notificationService');
const { processDispatchableOrders } = require('../services/driverDispatchService');
const { assertTransition, computeTotals } = require('../services/orderService');
const {
  ORDER_STATUS,
  RESTAURANT_STATUS,
  DRIVER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
} = require('../utils/constants');

// =====================================================
// CLIENT
// =====================================================

// POST /api/v1/client/orders
const createOrder = asyncHandler(async (req, res) => {
  const { restaurant, items, deliveryAddress, notes, paymentMethod } = req.body;

  // Restaurant actif + ouvert
  const resto = await Restaurant.findById(restaurant);
  if (!resto) throw new ApiError(404, 'Restaurant introuvable', 'NOT_FOUND');
  if (resto.status !== RESTAURANT_STATUS.ACTIVE) {
    throw new ApiError(400, 'Restaurant non actif', 'RESTAURANT_NOT_ACTIVE');
  }
  if (!resto.isOpen) {
    throw new ApiError(400, 'Restaurant ferme', 'RESTAURANT_CLOSED');
  }

  // Charger les produits reels (snapshot)
  const productIds = items.map((i) => i.product);
  const dbProducts = await Product.find({
    _id: { $in: productIds },
    restaurant: resto._id,
    isAvailable: true,
  });

  if (dbProducts.length !== productIds.length) {
    throw new ApiError(400, 'Certains produits sont invalides ou indisponibles', 'INVALID_ITEMS');
  }

  const snapshotItems = items.map((i) => {
    const p = dbProducts.find((x) => String(x._id) === String(i.product));
    return {
      product: p._id,
      name: p.name,
      price: p.price,
      quantity: i.quantity,
    };
  });

  const { subtotal, total } = computeTotals(snapshotItems, resto.deliveryFee);

  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    client: req.user._id,
    restaurant: resto._id,
    items: snapshotItems,
    subtotal,
    deliveryFee: resto.deliveryFee,
    total,
    deliveryAddress,
    paymentMethod: paymentMethod || PAYMENT_METHOD.CASH_ON_DELIVERY,
    paymentStatus: PAYMENT_STATUS.PENDING,
    status: ORDER_STATUS.PENDING,
    statusHistory: [
      { status: ORDER_STATUS.PENDING, changedBy: req.user._id, changedAt: new Date() },
    ],
    notes,
  });

  notifyOrderEvent('new_order', order).catch((e) => console.error('notif:', e.message));

  res.status(201).json({
    success: true,
    message: 'Commande creee',
    data: { order },
  });
});

// GET /api/v1/client/orders
const getMyOrders = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = { client: req.user._id };
  if (status) filter.status = status;

  const skip = (Number(page) - 1) * Number(limit);

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('restaurant', 'name slug logo')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Order.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      orders,
      pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / Number(limit)) },
    },
  });
});

// GET /api/v1/client/orders/:id
const getMyOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, client: req.user._id })
    .populate('restaurant', 'name slug logo address phone')
    .populate('driver', 'vehicleType');

  if (!order) throw new ApiError(404, 'Commande introuvable', 'NOT_FOUND');

  res.status(200).json({ success: true, data: { order } });
});

// PATCH /api/v1/client/orders/:id/cancel
const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, client: req.user._id });
  if (!order) throw new ApiError(404, 'Commande introuvable', 'NOT_FOUND');
  if (order.paymentStatus === PAYMENT_STATUS.PAID) {
    throw new ApiError(409, 'Une commande payee doit etre remboursee par le support avant annulation', 'REFUND_REQUIRED');
  }
  const paymentInProgress = await Payment.exists({ order: order._id, status: { $in: ['processing', 'pending'] } });
  if (paymentInProgress) {
    throw new ApiError(409, 'Un paiement en ligne est en cours de verification; contactez le support pour annuler', 'PAYMENT_IN_PROGRESS');
  }

  assertTransition(order.status, ORDER_STATUS.CANCELLED);

  const assignedDriverId = order.driver;
  order.status = ORDER_STATUS.CANCELLED;
  if (assignedDriverId) {
    order.driver = null;
    order.driverStatus = DRIVER_STATUS.CANCELLED;
    order.driverStatusHistory.push({
      status: DRIVER_STATUS.CANCELLED,
      changedBy: req.user._id,
      changedAt: new Date(),
      note: 'Commande annulee par le client',
    });
  }
  order.statusHistory.push({
    status: ORDER_STATUS.CANCELLED,
    changedBy: req.user._id,
    changedAt: new Date(),
    note: 'Annulee par le client',
  });
  await order.save();
  if (assignedDriverId) {
    await Driver.updateOne(
      { _id: assignedDriverId, isAvailable: false },
      { $set: { isAvailable: true } }
    );
  }

  res.status(200).json({ success: true, message: 'Commande annulee', data: { order } });
});

// =====================================================
// OWNER
// =====================================================

// GET /api/v1/owner/orders
const getRestaurantOrders = asyncHandler(async (req, res) => {
  // Un owner peut avoir plusieurs restaurants : on cherche les siens
  const restaurants = await Restaurant.find({ owner: req.user._id }).select('_id');
  const restoIds = restaurants.map((r) => r._id);

  const { status, page = 1, limit = 20 } = req.query;
  const filter = { restaurant: { $in: restoIds } };
  if (status) filter.status = status;

  const skip = (Number(page) - 1) * Number(limit);

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('client', 'firstName lastName phone')
      .populate('restaurant', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Order.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      orders,
      pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / Number(limit)) },
    },
  });
});

// Helper : charge la commande appartenant a un resto de l'owner
const findOwnedOrder = async (orderId, userId) => {
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Commande introuvable', 'NOT_FOUND');

  const owns = await Restaurant.exists({ _id: order.restaurant, owner: userId });
  if (!owns) throw new ApiError(403, 'Non autorise', 'FORBIDDEN');

  return order;
};

// PATCH /api/v1/owner/orders/:id/accept
const acceptOrder = asyncHandler(async (req, res) => {
  const order = await findOwnedOrder(req.params.id, req.user._id);
  assertTransition(order.status, ORDER_STATUS.ACCEPTED);

  order.status = ORDER_STATUS.ACCEPTED;
  order.statusHistory.push({ status: ORDER_STATUS.ACCEPTED, changedBy: req.user._id, changedAt: new Date() });
  await order.save();
  notifyOrderEvent('order_accepted', order).catch((e) => console.error('notif:', e.message));
  processDispatchableOrders().catch((e) =>
    console.error('driver dispatch:', e.message),
  );

  res.status(200).json({ success: true, message: 'Commande acceptee', data: { order } });
});

// PATCH /api/v1/owner/orders/:id/reject
const rejectOrder = asyncHandler(async (req, res) => {
  const order = await findOwnedOrder(req.params.id, req.user._id);
  if (order.paymentStatus === PAYMENT_STATUS.PAID) {
    throw new ApiError(409, 'Cette commande est deja payee et necessite un remboursement avant refus', 'REFUND_REQUIRED');
  }
  if (await Payment.exists({ order: order._id, status: { $in: ['processing', 'pending'] } })) {
    throw new ApiError(409, 'Un paiement en ligne est en cours; annulation indisponible', 'PAYMENT_IN_PROGRESS');
  }
  assertTransition(order.status, ORDER_STATUS.REJECTED);

  const assignedDriverId = order.driver;
  order.status = ORDER_STATUS.REJECTED;
  if (assignedDriverId) {
    order.driver = null;
    order.driverStatus = DRIVER_STATUS.CANCELLED;
    order.driverStatusHistory.push({
      status: DRIVER_STATUS.CANCELLED,
      changedBy: req.user._id,
      changedAt: new Date(),
      note: 'Commande refusee par le restaurant',
    });
  }
  order.statusHistory.push({
    status: ORDER_STATUS.REJECTED,
    changedBy: req.user._id,
    changedAt: new Date(),
    note: req.body.reason,
  });
  await order.save();
  if (assignedDriverId) {
    await Driver.updateOne(
      { _id: assignedDriverId, isAvailable: false },
      { $set: { isAvailable: true } }
    );
  }
  notifyOrderEvent('order_rejected', order).catch((e) => console.error('notif:', e.message));

  res.status(200).json({ success: true, message: 'Commande refusee', data: { order } });
});

// PATCH /api/v1/owner/orders/:id/preparing
const preparingOrder = asyncHandler(async (req, res) => {
  const order = await findOwnedOrder(req.params.id, req.user._id);
  assertTransition(order.status, ORDER_STATUS.PREPARING);

  order.status = ORDER_STATUS.PREPARING;
  order.statusHistory.push({ status: ORDER_STATUS.PREPARING, changedBy: req.user._id, changedAt: new Date() });
  await order.save();

  res.status(200).json({ success: true, message: 'Commande en preparation', data: { order } });
});

// PATCH /api/v1/owner/orders/:id/ready
const readyOrder = asyncHandler(async (req, res) => {
  const order = await findOwnedOrder(req.params.id, req.user._id);
  assertTransition(order.status, ORDER_STATUS.READY);

  order.status = ORDER_STATUS.READY;
  order.statusHistory.push({ status: ORDER_STATUS.READY, changedBy: req.user._id, changedAt: new Date() });
  await order.save();
  notifyOrderEvent('order_ready', order).catch((e) => console.error('notif:', e.message));
  processDispatchableOrders().catch((e) =>
    console.error('driver dispatch:', e.message),
  );

  res.status(200).json({ success: true, message: 'Commande prete', data: { order } });
});


// GET /api/v1/owner/orders/:id
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('client', 'firstName lastName phone email')
    .populate('restaurant', 'name address phone')
    .populate({ path: 'driver', populate: { path: 'user', select: 'firstName lastName phone' } });

  if (!order) throw new ApiError(404, 'Commande introuvable', 'NOT_FOUND');

  // Securite : le resto doit appartenir au owner
  const owns = await Restaurant.exists({ _id: order.restaurant, owner: req.user._id });
  if (!owns) throw new ApiError(403, 'Non autorise', 'FORBIDDEN');

  res.status(200).json({ success: true, data: { order } });
});

module.exports = {
  // Client
  createOrder,
  getMyOrders,
  getMyOrderById,
  cancelMyOrder,
  // Owner
  getRestaurantOrders,
  acceptOrder,
  rejectOrder,
  preparingOrder,
  readyOrder,
  getOrderById,
};


