const express = require('express');
const router = express.Router();

const {
  listPublicRestaurants,
  getPublicRestaurant,
  getPublicMenu,
} = require('../controllers/menuController');

const {
  createOrder,
  getMyOrders,
  getMyOrderById,
  cancelMyOrder,
} = require('../controllers/orderController');
const {
  getMyFavorites,
  addFavorite,
  removeFavorite,
} = require('../controllers/favoriteController');

const { protect, authorize, checkActive } = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { createOrderValidator } = require('../validators/orderValidator');
const { ROLES } = require('../utils/constants');

// === Routes publiques ===
router.get('/restaurants', listPublicRestaurants);
router.get('/restaurants/:id', getPublicRestaurant);
router.get('/restaurants/:id/menu', getPublicMenu);

// === Routes client (auth requise) ===
router.use(protect, checkActive, authorize(ROLES.CLIENT));

router.get('/favorites', getMyFavorites);
router.post('/favorites/:restaurantId', addFavorite);
router.delete('/favorites/:restaurantId', removeFavorite);

router.post('/orders', createOrderValidator, validate, createOrder);
router.get('/orders', getMyOrders);
router.get('/orders/:id', getMyOrderById);
router.patch('/orders/:id/cancel', cancelMyOrder);

module.exports = router;
