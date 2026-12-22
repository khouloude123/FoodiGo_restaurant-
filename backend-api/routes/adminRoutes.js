const express = require('express');
const router = express.Router();

const {
  getAllRestaurants,
  getRestaurantOwners,
  getPendingRestaurants,
  getRestaurantByIdAdmin,
  approveRestaurant,
  rejectRestaurant,
  blockRestaurant,
  unblockRestaurant,
  createRestaurantAdmin,
  updateRestaurantAdmin,
  deleteRestaurantAdmin,
} = require('../controllers/restaurantController');

const {
  createDriver,
  getDrivers,
  updateDriverStatus,
  updateDriverAdmin,
  deleteDriverAdmin,
  assignDriverToOrder,
  getAllOrders,
  getOrderById,
} = require('../controllers/driverController');

const { getAdminStats } = require('../controllers/statsController');
const { getAllWallets } = require('../controllers/adminWalletController');
const { getClients, getClientById, updateClientStatus } = require('../controllers/clientAdminController');
const {
  getAdminPayments,
  getAdminCommissions,
  getAdminTransactions,
  getPlatformSettings,
  updatePlatformSettings,
} = require('../controllers/adminFinanceController');
const { getAdminRechargeRequests, approveRechargeRequest, rejectRechargeRequest } = require('../controllers/rechargeController');
const { sendGroupNotification } = require('../controllers/adminNotificationController');

const { protect, authorize, checkActive } = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const upload = require('../middlewares/uploadMiddleware');
const { createDriverValidator } = require('../validators/driverValidator');
const { ROLES } = require('../utils/constants');

router.use(protect, checkActive, authorize(ROLES.SUPER_ADMIN));

// === Stats ===
router.get('/stats', getAdminStats);
router.get('/wallets', getAllWallets);
router.get('/payments', getAdminPayments);
router.get('/commissions', getAdminCommissions);
router.get('/transactions', getAdminTransactions);
router.get('/recharges', getAdminRechargeRequests);
router.patch('/recharges/:id/approve', approveRechargeRequest);
router.patch('/recharges/:id/reject', rejectRechargeRequest);
router.post('/notifications', sendGroupNotification);
router.route('/settings').get(getPlatformSettings).put(updatePlatformSettings);

// === Restaurants ===
router.get('/restaurants', getAllRestaurants);
router.get('/restaurant-owners', getRestaurantOwners);
router.get('/restaurants/pending', getPendingRestaurants);
router.get('/restaurants/:id', getRestaurantByIdAdmin);
router.patch('/restaurants/:id/approve', approveRestaurant);
router.patch('/restaurants/:id/reject', rejectRestaurant);
router.patch('/restaurants/:id/block', blockRestaurant);
router.patch('/restaurants/:id/unblock', unblockRestaurant);
router.post('/restaurants', upload.single('logo'), createRestaurantAdmin);
router.put('/restaurants/:id', upload.single('logo'), updateRestaurantAdmin);
router.delete('/restaurants/:id', deleteRestaurantAdmin);

// === Drivers ===
router.post('/drivers', createDriverValidator, validate, createDriver);
router.get('/drivers', getDrivers);
router.put('/drivers/:id', updateDriverAdmin);
router.delete('/drivers/:id', deleteDriverAdmin);
router.patch('/drivers/:id/status', updateDriverStatus);

// === Orders ===
router.get('/orders', getAllOrders);
router.get('/orders/:id', getOrderById);
router.post('/orders/:id/assign', assignDriverToOrder);

// === Clients ===
router.get('/clients', getClients);
router.get('/clients/:id', getClientById);
router.patch('/clients/:id/status', updateClientStatus);

module.exports = router;




