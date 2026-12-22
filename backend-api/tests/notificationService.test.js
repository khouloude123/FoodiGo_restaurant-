const test = require('node:test');
const assert = require('node:assert/strict');
const Notification = require('../models/Notification');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Driver = require('../models/Driver');
const { notifyOrderEvent } = require('../services/notificationService');

test('new orders notify both the restaurant owner and super admins', async () => {
  const originalCreate = Notification.create;
  const originalUserFind = User.find;
  const originalRestaurantFindById = Restaurant.findById;
  const createdNotifications = [];

  Notification.create = async (notification) => {
    createdNotifications.push(notification);
    return notification;
  };
  User.find = () => ({
    select: async () => [{ _id: 'admin-id' }],
  });
  Restaurant.findById = () => ({
    select: async () => ({ owner: 'restaurant-owner-id' }),
  });

  try {
    await notifyOrderEvent('new_order', {
      _id: 'order-id',
      restaurant: 'restaurant-id',
      orderNumber: 'GF-1001',
      total: 25,
    });

    assert.deepEqual(
      createdNotifications.map((notification) => notification.recipient).sort(),
      ['admin-id', 'restaurant-owner-id'],
    );
    assert.ok(
      createdNotifications.every(
        (notification) => notification.data.orderId === 'order-id',
      ),
    );
  } finally {
    Notification.create = originalCreate;
    User.find = originalUserFind;
    Restaurant.findById = originalRestaurantFindById;
  }
});

test('driver acceptance confirms the order to the client', async () => {
  const originalCreate = Notification.create;
  const createdNotifications = [];
  Notification.create = async (notification) => {
    createdNotifications.push(notification);
    return notification;
  };

  try {
    await notifyOrderEvent('driver_assigned', {
      _id: 'order-id',
      orderNumber: 'GF-1002',
      client: 'client-id',
      driver: 'driver-id',
      _driverUserId: 'driver-user-id',
    });

    const clientNotification = createdNotifications.find(
      (notification) => notification.recipient === 'client-id',
    );
    assert.equal(clientNotification.title, 'Commande confirmee');
    assert.match(clientNotification.message, /a accepte de la livrer/);
    assert.equal(clientNotification.data.orderId, 'order-id');
  } finally {
    Notification.create = originalCreate;
  }
});

test('accepting an offer does not send a duplicate offer notification to the driver', async () => {
  const originalCreate = Notification.create;
  const createdNotifications = [];
  Notification.create = async (notification) => {
    createdNotifications.push(notification);
    return notification;
  };

  try {
    await notifyOrderEvent('driver_offer_accepted', {
      _id: 'order-id',
      orderNumber: 'GF-1004',
      client: 'client-id',
      _driverUserId: 'driver-user-id',
    });

    assert.equal(createdNotifications.length, 1);
    assert.equal(createdNotifications[0].recipient, 'client-id');
  } finally {
    Notification.create = originalCreate;
  }
});

test('a ready order notifies its assigned driver and super admins', async () => {
  const originalCreate = Notification.create;
  const originalUserFind = User.find;
  const originalDriverFindById = Driver.findById;
  const createdNotifications = [];
  Notification.create = async (notification) => {
    createdNotifications.push(notification);
    return notification;
  };
  User.find = () => ({
    select: async () => [{ _id: 'admin-id' }],
  });
  Driver.findById = () => ({
    select: async () => ({ user: 'driver-user-id' }),
  });

  try {
    await notifyOrderEvent('order_ready', {
      _id: 'order-id',
      orderNumber: 'GF-1005',
      driver: 'driver-id',
    });

    assert.deepEqual(
      createdNotifications.map((notification) => notification.recipient).sort(),
      ['admin-id', 'driver-user-id'],
    );
    const driverNotification = createdNotifications.find(
      (notification) => notification.recipient === 'driver-user-id',
    );
    assert.equal(driverNotification.type, 'order_ready');
    assert.equal(driverNotification.data.orderId, 'order-id');
  } finally {
    Notification.create = originalCreate;
    User.find = originalUserFind;
    Driver.findById = originalDriverFindById;
  }
});

test('a dispatch offer notifies only the selected driver', async () => {
  const originalCreate = Notification.create;
  const createdNotifications = [];
  Notification.create = async (notification) => {
    createdNotifications.push(notification);
    return notification;
  };

  try {
    await notifyOrderEvent('driver_offer', {
      _id: 'order-id',
      orderNumber: 'GF-1003',
      restaurant: { name: 'FoodiGo Pizza' },
      client: { firstName: 'Sam', lastName: 'Ben Ali', phone: '20123456' },
      deliveryAddress: { street: 'Rue de Tunis', city: 'Sfax' },
      total: 32,
      deliveryFee: 5,
      _driverUserId: 'selected-driver-user-id',
      _driverOfferExpiresAt: new Date('2026-11-30T12:00:30.000Z'),
    });

    assert.equal(createdNotifications.length, 1);
    assert.equal(
      createdNotifications[0].recipient,
      'selected-driver-user-id',
    );
    assert.equal(createdNotifications[0].type, 'driver_offer');
    assert.equal(createdNotifications[0].data.orderId, 'order-id');
    assert.equal(createdNotifications[0].data.restaurantName, 'FoodiGo Pizza');
    assert.equal(createdNotifications[0].data.clientName, 'Sam Ben Ali');
    assert.equal(createdNotifications[0].data.deliveryAddress.city, 'Sfax');
    assert.match(createdNotifications[0].message, /GF-1003/);
    assert.match(createdNotifications[0].message, /Rue de Tunis, Sfax/);
  } finally {
    Notification.create = originalCreate;
  }
});
