const test = require('node:test');
const assert = require('node:assert/strict');
const Driver = require('../models/Driver');
const DriverOffer = require('../models/DriverOffer');
const Order = require('../models/Order');
const Notification = require('../models/Notification');
const driverDispatchService = require('../services/driverDispatchService');
const {
  acceptMission,
  getAvailableMissions,
  getMissionHistory,
  pickUpDelivery,
  updateAvailability,
  updateLocation,
} = require('../controllers/driverDeliveryController');

const invoke = (handler, req) =>
  new Promise((resolve, reject) => {
    const res = {
      statusCode: null,
      body: null,
      status(statusCode) {
        this.statusCode = statusCode;
        return this;
      },
      json(body) {
        this.body = body;
        resolve(this);
        return this;
      },
    };
    handler(req, res, reject);
  });

test('driver cannot accept a mission while offline', async () => {
  const findOne = Driver.findOne;
  Driver.findOne = async () => ({ isOnline: false });

  try {
    await assert.rejects(
      invoke(acceptMission, {
        user: { _id: 'driver-user-id' },
        params: { id: 'ready-order-id' },
      }),
      (error) =>
        error.statusCode === 409 && error.code === 'DRIVER_OFFLINE',
    );
  } finally {
    Driver.findOne = findOne;
  }
});

test('driver can accept an offer while the restaurant prepares the order', async () => {
  const originalFindOne = Driver.findOne;
  const originalFindOneAndUpdate = Driver.findOneAndUpdate;
  const originalOrderFindOne = Order.findOne;
  const originalOrderFindOneAndUpdate = Order.findOneAndUpdate;
  const originalDriverOfferUpdateOne = DriverOffer.updateOne;
  const originalNotificationCreate = Notification.create;
  const driver = {
    _id: 'driver-id',
    user: 'driver-user-id',
    isOnline: true,
    isAvailable: true,
    status: 'active',
    dismissedMissions: [],
    currentOfferOrder: 'order-id',
    currentOfferExpiresAt: new Date(Date.now() + 30_000),
  };
  Driver.findOne = async () => driver;
  Driver.findOneAndUpdate = async (_filter, update) => {
    assert.equal(update.$set.isAvailable, false);
    assert.equal(update.$set.currentOfferOrder, null);
    return { ...driver, user: null };
  };
  Order.findOne = (filter) => {
    assert.deepEqual(filter.status.$in, ['accepted', 'preparing', 'ready']);
    assert.equal(filter['currentDriverOffer.driver'], driver._id);
    return { select: async () => ({ _id: 'order-id' }) };
  };
  Order.findOneAndUpdate = async (filter, update) => {
    assert.deepEqual(filter.status.$in, ['accepted', 'preparing', 'ready']);
    assert.equal(filter['currentDriverOffer.driver'], driver._id);
    assert.equal(update.$set.driverStatus, 'accepted');
    assert.equal(update.$set.status, undefined);
    return {
      _id: 'order-id',
      orderNumber: 'GF-1001',
      status: 'preparing',
      driverStatus: update.$set.driverStatus,
      driver: driver._id,
      client: 'client-id',
      _driverUserId: driver.user,
      async populate() {},
    };
  };
  DriverOffer.updateOne = async (_filter, update) => {
    assert.equal(update.$set.status, 'accepted');
    return { modifiedCount: 1 };
  };
  Notification.create = async () => ({});

  try {
    const response = await invoke(acceptMission, {
      user: { _id: driver.user },
      params: { id: 'order-id' },
    });

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.data.order.status, 'preparing');
    assert.equal(response.body.data.order.driverStatus, 'accepted');
  } finally {
    Driver.findOne = originalFindOne;
    Driver.findOneAndUpdate = originalFindOneAndUpdate;
    Order.findOne = originalOrderFindOne;
    Order.findOneAndUpdate = originalOrderFindOneAndUpdate;
    DriverOffer.updateOne = originalDriverOfferUpdateOne;
    Notification.create = originalNotificationCreate;
  }
});

test('available missions include only the offer addressed to this driver', async () => {
  const originalDriverFindOne = Driver.findOne;
  const originalOrderFind = Order.find;
  const driver = {
    _id: 'driver-id',
    dismissedMissions: ['dismissed-order-id'],
  };
  let missionFilter;
  Driver.findOne = async () => driver;
  Order.find = (filter) => {
    missionFilter = filter;
    const query = {
      populate() {
        return this;
      },
      sort() {
        return this;
      },
      limit: async () => [],
    };
    return query;
  };

  try {
    const response = await invoke(getAvailableMissions, {
      user: { _id: 'driver-user-id' },
      query: {},
    });

    assert.equal(response.statusCode, 200);
    assert.deepEqual(missionFilter.status.$in, ['accepted', 'preparing', 'ready']);
    assert.equal(missionFilter['currentDriverOffer.driver'], 'driver-id');
    assert.ok(missionFilter['currentDriverOffer.expiresAt'].$gt instanceof Date);
    assert.deepEqual(response.body.data.missions, []);
  } finally {
    Driver.findOne = originalDriverFindOne;
    Order.find = originalOrderFind;
  }
});

test('mission history includes every offer status for the current driver', async () => {
  const originalDriverFindOne = Driver.findOne;
  const originalDriverOfferFind = DriverOffer.find;
  const offers = [
    { _id: 'accepted-offer', status: 'accepted' },
    { _id: 'rejected-offer', status: 'rejected' },
    { _id: 'expired-offer', status: 'timed_out' },
  ];
  Driver.findOne = async () => ({ _id: 'driver-id' });
  DriverOffer.find = (filter) => {
    assert.deepEqual(filter, { driver: 'driver-id' });
    const query = {
      populate() {
        return this;
      },
      sort(order) {
        assert.deepEqual(order, { offeredAt: -1 });
        return this;
      },
      limit: async (limit) => {
        assert.equal(limit, 50);
        return offers;
      },
    };
    return query;
  };

  try {
    const response = await invoke(getMissionHistory, {
      user: { _id: 'driver-user-id' },
      query: {},
    });

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.data.count, 3);
    assert.deepEqual(
      response.body.data.history.map((offer) => offer.status),
      ['accepted', 'rejected', 'timed_out'],
    );
  } finally {
    Driver.findOne = originalDriverFindOne;
    DriverOffer.find = originalDriverOfferFind;
  }
});

test('assigned legacy mission with available status can be picked up', async () => {
  const originalDriverFindOne = Driver.findOne;
  const originalOrderFindOne = Order.findOne;
  const originalNotificationCreate = Notification.create;
  const driver = { _id: 'driver-id' };
  const order = {
    _id: 'order-id',
    orderNumber: 'GF-1002',
    status: 'ready',
    driverStatus: 'available',
    driver: driver._id,
    client: 'client-id',
    restaurant: 'restaurant-id',
    paymentMethod: 'cash_on_delivery',
    paymentStatus: 'pending',
    statusHistory: [],
    driverStatusHistory: [],
    async save() {},
  };
  Driver.findOne = async () => driver;
  Order.findOne = async () => order;
  Notification.create = async () => ({});

  try {
    const response = await invoke(pickUpDelivery, {
      user: { _id: 'driver-user-id' },
      params: { id: order._id },
    });

    assert.equal(response.statusCode, 200);
    assert.equal(order.status, 'picked_up');
    assert.equal(order.driverStatus, 'picked_up');
  } finally {
    Driver.findOne = originalDriverFindOne;
    Order.findOne = originalOrderFindOne;
    Notification.create = originalNotificationCreate;
  }
});

test('availability toggle records online time for the current day', async () => {
  const findOne = Driver.findOne;
  const originalOrderFindOne = Order.findOne;
  const originalProcessDispatchableOrders =
    driverDispatchService.processDispatchableOrders;
  const now = new Date();
  const driver = {
    isOnline: false,
    isAvailable: true,
    onlineSince: null,
    onlineSecondsToday: 0,
    onlineDate: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
    async save() {},
  };
  Driver.findOne = async () => driver;
  Order.findOne = async () => null;
  driverDispatchService.processDispatchableOrders = async () => {};

  try {
    const onlineResponse = await invoke(updateAvailability, {
      user: { _id: 'driver-user-id' },
      body: { isOnline: true },
    });
    assert.equal(onlineResponse.statusCode, 200);
    assert.equal(onlineResponse.body.data.isOnline, true);
    assert.ok(driver.onlineSince instanceof Date);

    driver.onlineSince = new Date(Date.now() - 70_000);
    const offlineResponse = await invoke(updateAvailability, {
      user: { _id: 'driver-user-id' },
      body: { isOnline: false },
    });
    assert.equal(offlineResponse.body.data.isOnline, false);
    assert.equal(driver.onlineSince, null);
    assert.ok(driver.onlineSecondsToday >= 69);
  } finally {
    Driver.findOne = findOne;
    Order.findOne = originalOrderFindOne;
    driverDispatchService.processDispatchableOrders =
      originalProcessDispatchableOrders;
  }
});

test('location endpoint rejects coordinates outside GPS bounds', async () => {
  await assert.rejects(
    invoke(updateLocation, {
      user: { _id: 'driver-user-id' },
      body: { lat: 91, lng: 10 },
    }),
    (error) =>
      error.statusCode === 400 && error.code === 'INVALID_LOCATION',
  );
});
