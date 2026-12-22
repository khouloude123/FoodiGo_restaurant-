// =====================================================
// FoodiGo — controllers/driverDeliveryController.js
// Cote LIVREUR (mes livraisons + mise a jour statut)
// =====================================================

const Driver = require('../models/Driver');
const DriverOffer = require('../models/DriverOffer');
const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');
const { notifyOrderEvent } = require('../services/notificationService');
const ApiError = require('../utils/ApiError');
const { assertTransition } = require('../services/orderService');
const { settleDeliveredOrder } = require('../services/financeService');
const {
  ORDER_STATUS,
  DRIVER_STATUS,
  USER_STATUS,
} = require('../utils/constants');
const driverDispatchService = require('../services/driverDispatchService');
const {
  DISPATCHABLE_ORDER_STATUSES,
  releaseDriverOffer,
} = driverDispatchService;

// Helper : recupere le profil Driver du user connecte
const getMyDriverProfile = async (userId) => {
  const driver = await Driver.findOne({ user: userId });
  if (!driver) throw new ApiError(404, 'Profil livreur introuvable', 'DRIVER_PROFILE_NOT_FOUND');
  return driver;
};

// GET /api/v1/driver/me
const getMe = asyncHandler(async (req, res) => {
  const driver = await Driver.findOne({ user: req.user._id }).populate(
    'user',
    'firstName lastName email phone status'
  );
  if (!driver) throw new ApiError(404, 'Profil livreur introuvable', 'DRIVER_PROFILE_NOT_FOUND');

  res.status(200).json({ success: true, data: { driver } });
});

// GET /api/v1/driver/deliveries
// Par defaut : livraisons en cours (hors delivered)
const getMyDeliveries = asyncHandler(async (req, res) => {
  const driver = await getMyDriverProfile(req.user._id);

  const { status, includeCompleted } = req.query;
  const filter = { driver: driver._id };
  if (status) {
    filter.status = status;
  } else if (!includeCompleted || includeCompleted === 'false') {
    filter.status = { $ne: ORDER_STATUS.DELIVERED };
  }

  const orders = await Order.find(filter)
    .populate('client', 'firstName lastName phone')
    .populate('restaurant', 'name address phone')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: { deliveries: orders, count: orders.length },
  });
});

// GET /api/v1/driver/missions/available
const getAvailableMissions = asyncHandler(async (req, res) => {
  const driver = await getMyDriverProfile(req.user._id);
  const limit = Math.min(Math.max(Number(req.query.limit) || 8, 1), 30);
  const now = new Date();
  const missions = await Order.find({
    status: { $in: DISPATCHABLE_ORDER_STATUSES },
    driver: null,
    'currentDriverOffer.driver': driver._id,
    'currentDriverOffer.expiresAt': { $gt: now },
  })
    .populate('client', 'firstName lastName phone')
    .populate('restaurant', 'name address phone')
    .sort({ createdAt: 1 })
    .limit(limit);

  res.status(200).json({
    success: true,
    data: { missions, count: missions.length },
  });
});

// GET /api/v1/driver/missions/history
const getMissionHistory = asyncHandler(async (req, res) => {
  const driver = await getMyDriverProfile(req.user._id);
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
  const offers = await DriverOffer.find({ driver: driver._id })
    .populate({
      path: 'order',
      select: 'orderNumber status driverStatus total deliveryFee deliveryAddress createdAt restaurant client',
      populate: [
        { path: 'restaurant', select: 'name address' },
        { path: 'client', select: 'firstName lastName' },
      ],
    })
    .sort({ offeredAt: -1 })
    .limit(limit);

  res.status(200).json({
    success: true,
    data: { history: offers, count: offers.length },
  });
});

// POST /api/v1/driver/missions/:id/accept
const acceptMission = asyncHandler(async (req, res) => {
  const driver = await getMyDriverProfile(req.user._id);
  if (!driver.isOnline) {
    throw new ApiError(409, 'Passez en ligne pour accepter une mission', 'DRIVER_OFFLINE');
  }

  const now = new Date();
  const activeOffer = await Order.findOne({
    _id: req.params.id,
    status: { $in: DISPATCHABLE_ORDER_STATUSES },
    driver: null,
    'currentDriverOffer.driver': driver._id,
    'currentDriverOffer.expiresAt': { $gt: now },
  }).select('_id');
  if (!activeOffer) {
    throw new ApiError(409, 'Cette offre n’est plus disponible', 'MISSION_UNAVAILABLE');
  }

  const reservedDriver = await Driver.findOneAndUpdate(
    {
      _id: driver._id,
      status: USER_STATUS.ACTIVE,
      isOnline: true,
      isAvailable: true,
      currentOfferOrder: req.params.id,
      currentOfferExpiresAt: { $gt: now },
    },
    {
      $set: {
        isAvailable: false,
        currentOfferOrder: null,
        currentOfferExpiresAt: null,
      },
    },
    { new: true }
  );
  if (!reservedDriver) {
    throw new ApiError(409, 'Vous avez deja une livraison en cours', 'DRIVER_UNAVAILABLE');
  }

  let order;
  try {
    order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        status: { $in: DISPATCHABLE_ORDER_STATUSES },
        driver: null,
        'currentDriverOffer.driver': driver._id,
        'currentDriverOffer.expiresAt': { $gt: now },
      },
      {
        $set: {
          driver: reservedDriver._id,
          driverStatus: DRIVER_STATUS.ACCEPTED,
          'currentDriverOffer.driver': null,
          'currentDriverOffer.offeredAt': null,
          'currentDriverOffer.expiresAt': null,
        },
        $push: {
          driverStatusHistory: {
            status: DRIVER_STATUS.ACCEPTED,
            changedBy: req.user._id,
            changedAt: new Date(),
            note: 'Mission acceptee par le livreur',
          },
        },
      },
      { new: true, runValidators: true }
    );
  } catch (error) {
    await Driver.updateOne(
      { _id: reservedDriver._id, isAvailable: false },
      { $set: { isAvailable: true } }
    );
    throw error;
  }

  if (!order) {
    await Driver.updateOne(
      { _id: reservedDriver._id, isAvailable: false },
      {
        $set: {
          isAvailable: true,
          currentOfferOrder: null,
          currentOfferExpiresAt: null,
        },
      }
    );
    throw new ApiError(409, 'Cette mission n’est plus disponible', 'MISSION_UNAVAILABLE');
  }

  await DriverOffer.updateOne(
    {
      order: order._id,
      driver: reservedDriver._id,
      status: 'offered',
    },
    {
      $set: {
        status: 'accepted',
        respondedAt: now,
      },
    },
  );
  await order.populate([
    { path: 'client', select: 'firstName lastName phone' },
    { path: 'restaurant', select: 'name address phone' },
  ]);
  order._driverUserId = reservedDriver.user;
  notifyOrderEvent('driver_offer_accepted', order).catch((error) =>
    console.error('notif:', error.message)
  );

  res.status(200).json({
    success: true,
    message: 'Mission acceptee',
    data: { order },
  });
});

// POST /api/v1/driver/missions/:id/reject
const rejectMission = asyncHandler(async (req, res) => {
  const driver = await getMyDriverProfile(req.user._id);
  const now = new Date();
  const mission = await Order.findOneAndUpdate({
    _id: req.params.id,
    status: { $in: DISPATCHABLE_ORDER_STATUSES },
    driver: null,
    'currentDriverOffer.driver': driver._id,
    'currentDriverOffer.expiresAt': { $gt: now },
  }, {
    $set: {
      'currentDriverOffer.driver': null,
      'currentDriverOffer.offeredAt': null,
      'currentDriverOffer.expiresAt': null,
    },
  }, { new: true });
  if (!mission) {
    throw new ApiError(409, 'Cette mission n’est plus disponible', 'MISSION_UNAVAILABLE');
  }

  await DriverOffer.updateOne(
    {
      order: mission._id,
      driver: driver._id,
      status: 'offered',
    },
    { $set: { status: 'rejected', respondedAt: now } },
  );
  await Driver.updateOne(
    { _id: driver._id, currentOfferOrder: mission._id },
    { $set: { currentOfferOrder: null, currentOfferExpiresAt: null } },
  );
  await driverDispatchService.processDispatchableOrders();
  res.status(200).json({ success: true, message: 'Mission refusee' });
});

// PATCH /api/v1/driver/availability
const updateAvailability = asyncHandler(async (req, res) => {
  if (typeof req.body.isOnline !== 'boolean') {
    throw new ApiError(400, 'isOnline doit etre un booleen', 'INVALID_AVAILABILITY');
  }

  const driver = await getMyDriverProfile(req.user._id);
  const now = new Date();
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);
  const sameDay =
    driver.onlineDate?.toISOString().slice(0, 10) ===
    dayStart.toISOString().slice(0, 10);

  if (!sameDay) {
    driver.onlineSecondsToday = 0;
    driver.onlineDate = dayStart;
    if (driver.isOnline) driver.onlineSince = dayStart;
  }

  if (driver.isOnline !== req.body.isOnline) {
    if (req.body.isOnline) {
      driver.onlineSince = now;
    } else {
      if (driver.onlineSince) {
        driver.onlineSecondsToday += Math.max(
          0,
          Math.floor((now.getTime() - driver.onlineSince.getTime()) / 1000)
        );
      }
      driver.onlineSince = null;
    }
    driver.isOnline = req.body.isOnline;
  }

  await driver.save();
  if (req.body.isOnline) {
    driverDispatchService.processDispatchableOrders().catch((error) =>
      console.error('driver dispatch:', error.message),
    );
  } else {
    await releaseDriverOffer(driver._id);
  }
  res.status(200).json({
    success: true,
    data: {
      isOnline: driver.isOnline,
      onlineSince: driver.onlineSince,
      onlineSecondsToday: driver.onlineSecondsToday,
      onlineDate: driver.onlineDate,
    },
  });
});

// PATCH /api/v1/driver/location
const updateLocation = asyncHandler(async (req, res) => {
  const { lat, lng } = req.body;
  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number' ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    throw new ApiError(400, 'Coordonnees GPS invalides', 'INVALID_LOCATION');
  }

  const driver = await getMyDriverProfile(req.user._id);
  if (!driver.isOnline) {
    throw new ApiError(409, 'Activez votre statut en ligne avant le GPS', 'DRIVER_OFFLINE');
  }

  driver.currentLocation = { lat, lng };
  await driver.save();
  res.status(200).json({ success: true, data: { currentLocation: driver.currentLocation } });
});

// GET /api/v1/driver/deliveries/:id
const getDeliveryById = asyncHandler(async (req, res) => {
  const driver = await getMyDriverProfile(req.user._id);

  const order = await Order.findOne({ _id: req.params.id, driver: driver._id })
    .populate('client', 'firstName lastName phone')
    .populate('restaurant', 'name address phone');

  if (!order) throw new ApiError(404, 'Livraison introuvable', 'NOT_FOUND');

  res.status(200).json({ success: true, data: { order } });
});

// Helper : transition autorisee cote livreur
const changeStatus = async (orderId, userId, newStatus, note) => {
  const driver = await getMyDriverProfile(userId);

  const order = await Order.findOne({ _id: orderId, driver: driver._id });
  if (!order) throw new ApiError(404, 'Livraison introuvable', 'NOT_FOUND');

  if (order.status === newStatus) return order;
  const driverStatus =
    !order.driverStatus || order.driverStatus === DRIVER_STATUS.AVAILABLE
      ? DRIVER_STATUS.ACCEPTED
      : order.driverStatus;

  if (newStatus === ORDER_STATUS.PICKED_UP) {
    if (driverStatus !== DRIVER_STATUS.ACCEPTED) {
      throw new ApiError(409, 'Cette mission ne peut pas etre recuperee', 'INVALID_DELIVERY_STATUS');
    }
    if (
      order.status !== ORDER_STATUS.READY &&
      order.status !== ORDER_STATUS.ASSIGNED_TO_DELIVERY
    ) {
      throw new ApiError(
        409,
        'La commande sera recuperable quand le restaurant l’aura preparee',
        'ORDER_NOT_READY'
      );
    }
    if (order.status === ORDER_STATUS.READY) {
      assertTransition(order.status, ORDER_STATUS.ASSIGNED_TO_DELIVERY);
      order.statusHistory.push({
        status: ORDER_STATUS.ASSIGNED_TO_DELIVERY,
        changedBy: userId,
        changedAt: new Date(),
        note: 'Commande prete pour le livreur',
      });
      order.status = ORDER_STATUS.ASSIGNED_TO_DELIVERY;
    }
  } else if (
    newStatus === ORDER_STATUS.ON_THE_WAY &&
    driverStatus !== DRIVER_STATUS.PICKED_UP
  ) {
    throw new ApiError(409, 'La commande doit d’abord etre recuperee', 'INVALID_DELIVERY_STATUS');
  } else if (
    newStatus === ORDER_STATUS.DELIVERED &&
    driverStatus !== DRIVER_STATUS.ON_THE_WAY
  ) {
    throw new ApiError(409, 'La commande doit etre en route avant la livraison', 'INVALID_DELIVERY_STATUS');
  }

  assertTransition(order.status, newStatus);

  order.status = newStatus;
  order.driverStatus = newStatus;
  if (newStatus === ORDER_STATUS.DELIVERED && order.paymentMethod === 'cash_on_delivery') {
    order.paymentStatus = 'paid';
  }
  if (newStatus === ORDER_STATUS.DELIVERED && order.paymentStatus !== 'paid') {
    throw new ApiError(409, 'Le paiement doit etre confirme avant de terminer la livraison', 'PAYMENT_NOT_CONFIRMED');
  }
  order.statusHistory.push({ status: newStatus, changedBy: userId, changedAt: new Date(), note });
  order.driverStatusHistory.push({
    status: newStatus,
    changedBy: userId,
    changedAt: new Date(),
    note,
  });
  await order.save();

  return order;
};

// PATCH /api/v1/driver/deliveries/:id/pick-up
const pickUpDelivery = asyncHandler(async (req, res) => {
  const order = await changeStatus(req.params.id, req.user._id, ORDER_STATUS.PICKED_UP, 'Recuperee par le livreur');
  notifyOrderEvent('order_picked_up', order).catch((e) => console.error('notif:', e.message));
  res.status(200).json({ success: true, message: 'Commande recuperee', data: { order } });
});

// PATCH /api/v1/driver/deliveries/:id/on-the-way
const onTheWayDelivery = asyncHandler(async (req, res) => {
  const order = await changeStatus(req.params.id, req.user._id, ORDER_STATUS.ON_THE_WAY, 'En route vers le client');
  notifyOrderEvent('order_on_the_way', order).catch((e) => console.error('notif:', e.message));
  res.status(200).json({ success: true, message: 'En route', data: { order } });
});

// PATCH /api/v1/driver/deliveries/:id/delivered
const deliveredDelivery = asyncHandler(async (req, res) => {
  const order = await changeStatus(req.params.id, req.user._id, ORDER_STATUS.DELIVERED, 'Livree');
  const commission = await settleDeliveredOrder(order._id);
  if (commission) {
    order.commissionRate = commission.rate;
    order.platformCommission = commission.amount;
    order.restaurantEarnings = commission.restaurantEarnings;
    order.commissionSettledAt = commission.settledAt;
  }
  const driver = await Driver.findById(order.driver);
  if (driver) {
    driver.isAvailable = true;
    await driver.save();
  }
  notifyOrderEvent('order_delivered', order).catch((e) => console.error('notif:', e.message));
  driverDispatchService.processDispatchableOrders().catch((error) =>
    console.error('driver dispatch:', error.message),
  );

  res.status(200).json({ success: true, message: 'Commande livree', data: { order } });
});

module.exports = {
  getMe,
  getMyDeliveries,
  getAvailableMissions,
  getMissionHistory,
  acceptMission,
  rejectMission,
  updateAvailability,
  updateLocation,
  getDeliveryById,
  pickUpDelivery,
  onTheWayDelivery,
  deliveredDelivery,
};

