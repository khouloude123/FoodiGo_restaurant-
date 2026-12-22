const express = require('express');
const router = express.Router();

const {
  createRestaurant,
  getMyRestaurants,
  getMyRestaurantById,
  updateMyRestaurant,
  toggleOpen,
  updateHours,
} = require('../controllers/restaurantController');

const {
  createCategory,
  getCategories,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');

const {
  createProduct,
  getProducts,
  updateProduct,
  deleteProduct,
  toggleAvailability,
} = require('../controllers/productController');

const {
  getRestaurantOrders,
  acceptOrder,
  rejectOrder,
  preparingOrder,
  readyOrder,
  getOrderById,
} = require('../controllers/orderController');

const { getOwnerStats } = require('../controllers/ownerStatsController');
const { protect, authorize, checkActive } = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const upload = require('../middlewares/uploadMiddleware');

const { createRestaurantValidator, updateRestaurantValidator } = require('../validators/restaurantValidator');
const { createCategoryValidator, updateCategoryValidator } = require('../validators/categoryValidator');
const { createProductValidator, updateProductValidator } = require('../validators/productValidator');

const { ROLES } = require('../utils/constants');

router.use(protect, checkActive, authorize(ROLES.RESTAURANT_OWNER));

router.get('/stats', getOwnerStats);

// === Restaurants ===
router.route('/restaurants')
  .post(upload.single('logo'), createRestaurantValidator, validate, createRestaurant)
  .get(getMyRestaurants);

router.route('/restaurants/:id')
  .get(getMyRestaurantById)
  .put(upload.single('logo'), updateRestaurantValidator, validate, updateMyRestaurant);

router.patch('/restaurants/:id/toggle-open', toggleOpen);
router.put('/restaurants/:id/hours', updateHours);

// === Categories ===
router.route('/restaurants/:restoId/categories')
  .post(createCategoryValidator, validate, createCategory)
  .get(getCategories);

router.route('/categories/:id')
  .put(updateCategoryValidator, validate, updateCategory)
  .delete(deleteCategory);

// === Produits ===
router.route('/restaurants/:restoId/products')
  .post(upload.single('image'), createProductValidator, validate, createProduct)
  .get(getProducts);

router.route('/products/:id')
  .put(upload.single('image'), updateProductValidator, validate, updateProduct)
  .delete(deleteProduct);

router.patch('/products/:id/availability', toggleAvailability);

// === Commandes (owner) ===
router.get('/orders', getRestaurantOrders);
router.patch('/orders/:id/accept', acceptOrder);
router.patch('/orders/:id/reject', rejectOrder);
router.patch('/orders/:id/preparing', preparingOrder);
router.patch('/orders/:id/ready', readyOrder);
router.get('/orders/:id', getOrderById);

module.exports = router;



