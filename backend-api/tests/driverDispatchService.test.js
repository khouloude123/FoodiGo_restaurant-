const test = require('node:test');
const assert = require('node:assert/strict');
const Driver = require('../models/Driver');
const DriverOffer = require('../models/DriverOffer');
const Notification = require('../models/Notification');
const Order = require('../models/Order');
const {
  processDispatchableOrders,
  DISPATCHABLE_ORDER_STATUSES,
} = require('../services/driverDispatchService');

const queryWithOrders = (orders) => ({
  populate() {
    return this;
  },
  sort() {
    return this;
  },
  limit: async () => orders,
});

test('accepted order is offered to the nearest available driver and recorded', async () => {
  const originals = {
    driverFind: Driver.find,
    driverFindOneAndUpdate: Driver.findOneAndUpdate,
    offerCreate: DriverOffer.create,
    notificationCreate: Notification.create,
    orderFind: Order.find,
    orderFindOneAndUpdate: Order.findOneAndUpdate,
  };
  const selectedDriver = {
    _id: 'near-driver',
    user: 'near-driver-user',
    currentLocation: { lat: 36.8, lng: 10.1 },
  };
  const candidates = [
    {
      _id: 'far-driver',
      user: 'far-driver-user',
      currentLocation: { lat: 36.9, lng: 10.2 },
    },
    selectedDriver,
  ];
  const order = {
    _id: 'ready-order',
    orderNumber: 'GF-2001',
    status: 'accepted',
    driver: null,
    currentDriverOffer: { driver: null, offeredAt: null, expiresAt: null },
    driverDispatchRound: 0,
    driverDispatchTriedDrivers: [],
    driverDispatchHistory: [],
    restaurant: {
      _id: 'restaurant-id',
      address: { coordinates: { lat: 36.801, lng: 10.101 } },
    },
    async save() {},
  };
  const createdOffers = [];
  const createdNotifications = [];
  let dispatchFilter;

  Driver.find = async () => candidates;
  Driver.findOneAndUpdate = async (filter, update) => {
    assert.equal(filter._id, selectedDriver._id);
    assert.equal(update.$set.currentOfferOrder, order._id);
    return selectedDriver;
  };
  DriverOffer.create = async (offer) => {
    createdOffers.push(offer);
    return offer;
  };
  Notification.create = async (notification) => {
    createdNotifications.push(notification);
    return notification;
  };
  Order.find = (filter) => {
    if (filter['currentDriverOffer.expiresAt']) {
      return { limit: async () => [] };
    }
    dispatchFilter = filter;
    return queryWithOrders([order]);
  };
  Order.findOneAndUpdate = async (filter, update) => {
    assert.equal(filter._id, order._id);
    assert.equal(update.$set.currentDriverOffer.driver, selectedDriver._id);
    order.driverDispatchRound = update.$set.driverDispatchRound;
    return order;
  };

  try {
    await processDispatchableOrders();

    assert.deepEqual(dispatchFilter.status.$in, DISPATCHABLE_ORDER_STATUSES);
    assert.equal(createdOffers.length, 1);
    assert.equal(createdOffers[0].driver, selectedDriver._id);
    assert.equal(createdOffers[0].status, 'offered');
    assert.equal(createdOffers[0].round, 1);
    assert.equal(createdNotifications.length, 1);
    assert.equal(createdNotifications[0].recipient, selectedDriver.user);
  } finally {
    Driver.find = originals.driverFind;
    Driver.findOneAndUpdate = originals.driverFindOneAndUpdate;
    DriverOffer.create = originals.offerCreate;
    Notification.create = originals.notificationCreate;
    Order.find = originals.orderFind;
    Order.findOneAndUpdate = originals.orderFindOneAndUpdate;
  }
});
