// =====================================================
// FoodiGo — controllers/driverController.js
// Cote ADMIN (gestion des livreurs + assignation)
// =====================================================

const User = require('../models/User');
const Driver = require('../models/Driver');
const Order = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const asyncHandler = require('../utils/asyncHandler');
const { notifyOrderEvent } = require('../services/notificationService');
const ApiError = require('../utils/ApiError');
const {
  ROLES,
  USER_STATUS,
  ORDER_STATUS,
  DRIVER_STATUS,
} = require('../utils/constants');

// POST /api/v1/admin/drivers
const createDriver = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, phone, cin, vehicleType, vehicleInfo, address } = req.body;

  const exists = await User.findOne({ email });
  if (exists) throw new ApiError(409, 'Email deja utilise', 'EMAIL_TAKEN');

  const cinExists = await Driver.findOne({ cin });
  if (cinExists) throw new ApiError(409, 'CIN deja utilise', 'CIN_TAKEN');

  const user = await User.create({
    firstName,
    lastName,
    email,
    password,
    phone,
    role: ROLES.DELIVERY_DRIVER,
    status: USER_STATUS.ACTIVE,
  });

  let driver;
  try {
    driver = await Driver.create({
      user: user._id,
      cin,
      address,
      vehicleType,
      vehicleInfo,
      status: USER_STATUS.ACTIVE,
      isOnline: false,
      isAvailable: true,
    });
  } catch (error) {
    await User.findByIdAndDelete(user._id);
    throw error;
  }

  res.status(201).json({
    success: true,
    message: 'Livreur cree',
    data: { user, driver },
  });
});

// GET /api/v1/admin/drivers
const getDrivers = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const drivers = await Driver.find(filter)
    .populate('user', 'firstName lastName email phone status')
    .sort({ createdAt: -1 });

  // Filtre texte cote app (simple)
  const result = search
    ? drivers.filter((d) => {
        const u = d.user || {};
        const txt = `${u.firstName} ${u.lastName} ${u.email} ${d.cin}`.toLowerCase();
        return txt.includes(search.toLowerCase());
      })
    : drivers;

  res.status(200).json({
    success: true,
    data: { drivers: result, count: result.length },
  });
});

// PATCH /api/v1/admin/drivers/:id/status
const updateDriverStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (![USER_STATUS.ACTIVE, USER_STATUS.BLOCKED].includes(status)) {
    throw new ApiError(400, 'Statut invalide', 'INVALID_STATUS');
  }

  const driver = await Driver.findById(req.params.id);
  if (!driver) throw new ApiError(404, 'Livreur introuvable', 'NOT_FOUND');

  driver.status = status;
  await driver.save();

  // Synchroniser le statut du compte user
  await User.findByIdAndUpdate(driver.user, { status });

  res.status(200).json({
    success: true,
    message: `Livreur ${status === USER_STATUS.BLOCKED ? 'bloque' : 'active'}`,
    data: { driver },
  });
});

// PUT /api/v1/admin/drivers/:id
const updateDriverAdmin = asyncHandler(async (req, res) => {
  const driver = await Driver.findById(req.params.id);
  if (!driver) throw new ApiError(404, 'Livreur introuvable', 'NOT_FOUND');

  const user = await User.findById(driver.user);
  if (!user) throw new ApiError(404, 'Compte utilisateur introuvable', 'NOT_FOUND');

  const {
    firstName,
    lastName,
    email,
    password,
    phone,
    cin,
    vehicleType,
    vehicleInfo,
    address,
  } = req.body;

  if (email && email.toLowerCase() !== user.email) {
    const emailExists = await User.findOne({ email: email.toLowerCase(), _id: { $ne: user._id } });
    if (emailExists) throw new ApiError(409, 'Email deja utilise', 'EMAIL_TAKEN');
  }

  if (cin && cin !== driver.cin) {
    const cinExists = await Driver.findOne({ cin, _id: { $ne: driver._id } });
    if (cinExists) throw new ApiError(409, 'CIN deja utilise', 'CIN_TAKEN');
  }

  if (firstName !== undefined) user.firstName = firstName;
  if (lastName !== undefined) user.lastName = lastName;
  if (email !== undefined) user.email = email.toLowerCase();
  if (phone !== undefined) user.phone = phone;
  if (password !== undefined && password !== '') {
    if (password.length < 6) throw new ApiError(400, 'Mot de passe : min 6', 'INVALID_PASSWORD');
    user.password = password;
  }
  await user.save();

  if (cin !== undefined) driver.cin = cin;
  if (address !== undefined) driver.address = address;
  if (vehicleType !== undefined) driver.vehicleType = vehicleType;
  if (vehicleInfo !== undefined) {
    driver.vehicleInfo = {
      plate: vehicleInfo.plate ?? driver.vehicleInfo?.plate,
      model: vehicleInfo.model ?? driver.vehicleInfo?.model,
    };
  }
  await driver.save();

  await driver.populate('user', 'firstName lastName email phone status');
  res.status(200).json({
    success: true,
    message: 'Livreur mis a jour',
    data: { driver },
  });
});

// DELETE /api/v1/admin/drivers/:id
const deleteDriverAdmin = asyncHandler(async (req, res) => {
  const driver = await Driver.findById(req.params.id);
  if (!driver) throw new ApiError(404, 'Livreur introuvable', 'NOT_FOUND');

  const activeOrder = await Order.findOne({
    driver: driver._id,
    status: { $nin: [ORDER_STATUS.DELIVERED, ORDER_STATUS.CANCELLED, ORDER_STATUS.REJECTED] },
  });
  if (activeOrder) {
    throw new ApiError(409, 'Impossible de supprimer un livreur avec une mission active', 'DRIVER_HAS_ACTIVE_ORDER');
  }

  await Promise.all([
    require('../models/Notification').deleteMany({ recipient: driver.user }),
    require('../models/DriverOffer').deleteMany({ driver: driver._id }),
  ]);
  await User.findByIdAndDelete(driver.user);
  await driver.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Livreur supprime',
  });
});

// POST /api/v1/admin/orders/:id/assign
// Assigner un livreur a une commande 'ready' OU 'assigned_to_delivery'
const assignDriverToOrder = asyncHandler(async (req, res) => {
  const { driverId } = req.body;
  if (!driverId) throw new ApiError(400, 'driverId requis', 'MISSING_DRIVER');

  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Commande introuvable', 'NOT_FOUND');

  if (order.status !== ORDER_STATUS.READY) {
    throw new ApiError(400, 'La commande doit etre en statut "ready"', 'INVALID_STATUS');
  }

  const driver = await Driver.findById(driverId);
  if (!driver) throw new ApiError(404, 'Livreur introuvable', 'NOT_FOUND');
  if (driver.status !== USER_STATUS.ACTIVE) {
    throw new ApiError(400, 'Livreur bloque', 'DRIVER_BLOCKED');
  }
  const reservedDriver = await Driver.findOneAndUpdate(
    { _id: driver._id, status: USER_STATUS.ACTIVE, isAvailable: true },
    { $set: { isAvailable: false } },
    { new: true }
  );
  if (!reservedDriver) throw new ApiError(409, 'Livreur deja occupe', 'DRIVER_UNAVAILABLE');

  let assignedOrder;
  try {
    assignedOrder = await Order.findOneAndUpdate(
      { _id: order._id, status: ORDER_STATUS.READY, driver: null },
      {
        $set: {
          driver: reservedDriver._id,
          status: ORDER_STATUS.ASSIGNED_TO_DELIVERY,
          driverStatus: DRIVER_STATUS.ACCEPTED,
        },
        $push: {
          statusHistory: {
            status: ORDER_STATUS.ASSIGNED_TO_DELIVERY,
            changedBy: req.user._id,
            changedAt: new Date(),
            note: `Livreur assigne : ${reservedDriver.cin}`,
          },
          driverStatusHistory: {
            status: DRIVER_STATUS.ACCEPTED,
            changedBy: req.user._id,
            changedAt: new Date(),
            note: `Livreur assigne : ${reservedDriver.cin}`,
          },
        },
      },
      { new: true, runValidators: true }
    );
  } catch (error) {
    await Driver.updateOne({ _id: reservedDriver._id, isAvailable: false }, { $set: { isAvailable: true } });
    throw error;
  }
  if (!assignedOrder) {
    await Driver.updateOne({ _id: reservedDriver._id, isAvailable: false }, { $set: { isAvailable: true } });
    throw new ApiError(409, 'La commande ou le livreur a deja ete assigne', 'ASSIGNMENT_CONFLICT');
  }

  assignedOrder._driverUserId = reservedDriver.user;
  notifyOrderEvent('driver_assigned', assignedOrder).catch((e) => console.error('notif:', e.message));

  res.status(200).json({
    success: true,
    message: 'Livreur assigne',
    data: { order: assignedOrder },
  });
});

// GET /api/v1/admin/orders (toutes commandes)
const getAllOrders = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const skip = (Number(page) - 1) * Number(limit);

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('client', 'firstName lastName email')
      .populate('restaurant', 'name')
      .populate({ path: 'driver', populate: { path: 'user', select: 'firstName lastName email' } })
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


// GET /api/v1/admin/orders/:id
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('client', 'firstName lastName email phone')
    .populate('restaurant', 'name address phone')
    .populate({ path: 'driver', populate: { path: 'user', select: 'firstName lastName email phone' } });

  if (!order) throw new ApiError(404, 'Commande introuvable', 'NOT_FOUND');

  res.status(200).json({ success: true, data: { order } });
});

module.exports = {
  createDriver,
  getDrivers,
  updateDriverStatus,
  updateDriverAdmin,
  deleteDriverAdmin,
  assignDriverToOrder,
  getAllOrders,
  getOrderById,
};


