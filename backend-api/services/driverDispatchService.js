const Driver = require('../models/Driver');
const DriverOffer = require('../models/DriverOffer');
const Order = require('../models/Order');
const {
  DRIVER_OFFER_STATUS,
  ORDER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  USER_STATUS,
} = require('../utils/constants');
const { notifyOrderEvent } = require('./notificationService');

const OFFER_TIMEOUT_MS = 30_000;
const RETRY_DELAY_MS = 60_000;
const NO_DRIVER_NOTICE_COOLDOWN_MS = 5 * 60_000;
const BATCH_SIZE = 100;
const DISPATCHABLE_ORDER_STATUSES = [
  ORDER_STATUS.ACCEPTED,
  ORDER_STATUS.PREPARING,
  ORDER_STATUS.READY,
];

let dispatchRunning = false;

const distanceMeters = (origin, destination) => {
  if (
    !Number.isFinite(origin?.lat) ||
    !Number.isFinite(origin?.lng) ||
    !Number.isFinite(destination?.lat) ||
    !Number.isFinite(destination?.lng)
  ) {
    return Number.POSITIVE_INFINITY;
  }

  const radians = (degrees) => (degrees * Math.PI) / 180;
  const earthRadiusMeters = 6_371_000;
  const latitudeDelta = radians(destination.lat - origin.lat);
  const longitudeDelta = radians(destination.lng - origin.lng);
  const originLatitude = radians(origin.lat);
  const destinationLatitude = radians(destination.lat);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(originLatitude) *
      Math.cos(destinationLatitude) *
      Math.sin(longitudeDelta / 2) ** 2;

  return 2 * earthRadiusMeters * Math.asin(Math.sqrt(haversine));
};

const expireOffers = async (now) => {
  const expiredOrders = await Order.find({
    status: { $in: DISPATCHABLE_ORDER_STATUSES },
    driver: null,
    'currentDriverOffer.driver': { $ne: null },
    'currentDriverOffer.expiresAt': { $lte: now },
  }).limit(BATCH_SIZE);

  for (const order of expiredOrders) {
    const offer = order.currentDriverOffer;
    const updated = await Order.findOneAndUpdate(
      {
        _id: order._id,
        status: { $in: DISPATCHABLE_ORDER_STATUSES },
        'currentDriverOffer.driver': offer.driver,
        'currentDriverOffer.expiresAt': { $lte: now },
      },
      {
        $set: {
          'currentDriverOffer.driver': null,
          'currentDriverOffer.offeredAt': null,
          'currentDriverOffer.expiresAt': null,
        },
      },
      { new: true },
    );

    if (!updated) continue;

    await DriverOffer.updateOne(
      {
        order: order._id,
        driver: offer.driver,
        status: DRIVER_OFFER_STATUS.OFFERED,
        round: order.driverDispatchRound,
      },
      {
        $set: {
          status: DRIVER_OFFER_STATUS.TIMED_OUT,
          respondedAt: now,
        },
      },
    );
    await Driver.updateOne(
      { _id: offer.driver, currentOfferOrder: order._id },
      { $set: { currentOfferOrder: null, currentOfferExpiresAt: null } },
    );
  }
};

const offerNextDriver = async (order, now) => {
  if (order.driverDispatchNextRetryAt && order.driverDispatchNextRetryAt <= now) {
    order.driverDispatchRound += 1;
    order.driverDispatchTriedDrivers = [];
    order.driverDispatchNextRetryAt = null;
    order.driverDispatchHistory.push({
      event: 'retry_started',
      round: order.driverDispatchRound,
      occurredAt: now,
    });
    await order.save();
  }

  const triedIds = (order.driverDispatchTriedDrivers || []).map((id) =>
    id.toString(),
  );
  const drivers = await Driver.find({
    _id: { $nin: order.driverDispatchTriedDrivers || [] },
    status: USER_STATUS.ACTIVE,
    isOnline: true,
    isAvailable: true,
    currentOfferOrder: null,
  });
  const restaurantCoordinates = order.restaurant?.address?.coordinates;
  const rankedDrivers = drivers
    .map((driver) => ({
      driver,
      distance: distanceMeters(
        driver.currentLocation,
        restaurantCoordinates,
      ),
    }))
    .filter(({ driver }) => !triedIds.includes(driver._id.toString()))
    .sort((left, right) => {
      if (left.distance !== right.distance) {
        return left.distance - right.distance;
      }
      return (
        new Date(left.driver.onlineSince || left.driver.updatedAt || 0) -
        new Date(right.driver.onlineSince || right.driver.updatedAt || 0)
      );
    });

  const expiresAt = new Date(now.getTime() + OFFER_TIMEOUT_MS);
  for (const candidate of rankedDrivers) {
    const reservedDriver = await Driver.findOneAndUpdate(
      {
        _id: candidate.driver._id,
        status: USER_STATUS.ACTIVE,
        isOnline: true,
        isAvailable: true,
        currentOfferOrder: null,
      },
      {
        $set: {
          currentOfferOrder: order._id,
          currentOfferExpiresAt: expiresAt,
        },
      },
      { new: true },
    );
    if (!reservedDriver) continue;

    const offeredAt = now;
    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        status: { $in: DISPATCHABLE_ORDER_STATUSES },
        driver: null,
        'currentDriverOffer.driver': null,
        driverDispatchTriedDrivers: { $ne: reservedDriver._id },
      },
      {
        $set: {
          currentDriverOffer: {
            driver: reservedDriver._id,
            offeredAt,
            expiresAt,
          },
          driverDispatchRound: Math.max(order.driverDispatchRound || 1, 1),
          driverDispatchNextRetryAt: null,
          driverDispatchNoDriverNotifiedAt: null,
        },
        $addToSet: { driverDispatchTriedDrivers: reservedDriver._id },
      },
      { new: true },
    );

    if (!updatedOrder) {
      await Driver.updateOne(
        { _id: reservedDriver._id, currentOfferOrder: order._id },
        { $set: { currentOfferOrder: null, currentOfferExpiresAt: null } },
      );
      continue;
    }

    try {
      await DriverOffer.create({
        order: order._id,
        driver: reservedDriver._id,
        status: DRIVER_OFFER_STATUS.OFFERED,
        round: updatedOrder.driverDispatchRound,
        distanceMeters: Number.isFinite(candidate.distance)
          ? candidate.distance
          : undefined,
        offeredAt,
        expiresAt,
      });
    } catch (error) {
      await Order.updateOne(
        {
          _id: order._id,
          'currentDriverOffer.driver': reservedDriver._id,
        },
        {
          $set: {
            'currentDriverOffer.driver': null,
            'currentDriverOffer.offeredAt': null,
            'currentDriverOffer.expiresAt': null,
          },
          $pull: { driverDispatchTriedDrivers: reservedDriver._id },
        },
      );
      await Driver.updateOne(
        { _id: reservedDriver._id, currentOfferOrder: order._id },
        { $set: { currentOfferOrder: null, currentOfferExpiresAt: null } },
      );
      throw error;
    }
    await notifyOrderEvent('driver_offer', {
      _id: order._id,
      orderNumber: order.orderNumber,
      restaurant: order.restaurant,
      client: order.client,
      deliveryAddress: order.deliveryAddress,
      total: order.total,
      deliveryFee: order.deliveryFee,
      _driverUserId: reservedDriver.user,
      _driverOfferExpiresAt: expiresAt,
    });
    return true;
  }

  const shouldNotify =
    !order.driverDispatchNoDriverNotifiedAt ||
    now.getTime() - order.driverDispatchNoDriverNotifiedAt.getTime() >=
      NO_DRIVER_NOTICE_COOLDOWN_MS;
  if (!order.driverDispatchNextRetryAt) {
    order.driverDispatchNextRetryAt = new Date(
      now.getTime() + RETRY_DELAY_MS,
    );
    order.driverDispatchHistory.push({
      event: 'no_drivers',
      round: order.driverDispatchRound,
      occurredAt: now,
    });
  }
  if (shouldNotify) {
    order.driverDispatchNoDriverNotifiedAt = now;
    await notifyOrderEvent('no_driver_available', order);
  }
  await order.save();
  return false;
};

const processDispatchableOrders = async () => {
  if (dispatchRunning) return;
  dispatchRunning = true;
  try {
    const now = new Date();
    await expireOffers(now);
    const orders = await Order.find({
      status: { $in: DISPATCHABLE_ORDER_STATUSES },
      driver: null,
      $and: [
        {
          $or: [
            { 'currentDriverOffer.driver': null },
            { 'currentDriverOffer.driver': { $exists: false } },
          ],
        },
        {
          $or: [
            { paymentMethod: PAYMENT_METHOD.CASH_ON_DELIVERY },
            { paymentStatus: PAYMENT_STATUS.PAID },
          ],
        },
      ],
    })
      .populate('restaurant', 'name owner address')
      .populate('client', 'firstName lastName phone')
      .sort({ createdAt: 1 })
      .limit(BATCH_SIZE);

    for (const order of orders) {
      await offerNextDriver(order, now);
    }
  } finally {
    dispatchRunning = false;
  }
};

const releaseDriverOffer = async (driverId) => {
  const offer = await Order.findOne({
    'currentDriverOffer.driver': driverId,
    status: { $in: DISPATCHABLE_ORDER_STATUSES },
    driver: null,
  });
  if (!offer) return;

  const now = new Date();
  const currentOffer = offer.currentDriverOffer;
  const updated = await Order.findOneAndUpdate(
    {
      _id: offer._id,
      status: { $in: DISPATCHABLE_ORDER_STATUSES },
      'currentDriverOffer.driver': driverId,
    },
    {
      $set: {
        'currentDriverOffer.driver': null,
        'currentDriverOffer.offeredAt': null,
        'currentDriverOffer.expiresAt': null,
      },
    },
    { new: true },
  );
  if (!updated) return;

  await DriverOffer.updateOne(
    {
      order: offer._id,
      driver: driverId,
      round: offer.driverDispatchRound,
      status: DRIVER_OFFER_STATUS.OFFERED,
    },
    {
      $set: {
        status: DRIVER_OFFER_STATUS.UNAVAILABLE,
        respondedAt: now,
      },
    },
  );
  await Driver.updateOne(
    { _id: driverId, currentOfferOrder: offer._id },
    { $set: { currentOfferOrder: null, currentOfferExpiresAt: null } },
  );
  await processDispatchableOrders();
};

module.exports = {
  OFFER_TIMEOUT_MS,
  DISPATCHABLE_ORDER_STATUSES,
  processDispatchableOrders,
  releaseDriverOffer,
};
