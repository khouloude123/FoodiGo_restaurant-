const Restaurant = require('../models/Restaurant');
const Category = require('../models/Category');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { RESTAURANT_STATUS } = require('../utils/constants');

// GET /api/v1/client/restaurants
const listPublicRestaurants = asyncHandler(async (req, res) => {
  const { search, city } = req.query;
  const filter = { status: RESTAURANT_STATUS.ACTIVE };
  if (search) filter.name = { $regex: search, $options: 'i' };
  if (city) filter['address.city'] = { $regex: city, $options: 'i' };

  const restaurants = await Restaurant.find(filter)
    .select('name slug logo description address isOpen rating deliveryFee')
    .sort({ isOpen: -1, rating: -1, createdAt: -1 });

  res.status(200).json({ success: true, data: { restaurants, count: restaurants.length } });
});

// GET /api/v1/client/restaurants/:id
const getPublicRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({
    _id: req.params.id,
    status: RESTAURANT_STATUS.ACTIVE,
  }).select('name slug logo description address phone openingHours isOpen rating deliveryFee');

  if (!restaurant) throw new ApiError(404, 'Restaurant introuvable', 'NOT_FOUND');

  res.status(200).json({ success: true, data: { restaurant } });
});

// GET /api/v1/client/restaurants/:id/menu
const getPublicMenu = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({
    _id: req.params.id,
    status: RESTAURANT_STATUS.ACTIVE,
  }).select('name slug logo isOpen deliveryFee');

  if (!restaurant) throw new ApiError(404, 'Restaurant introuvable', 'NOT_FOUND');

  const categories = await Category.find({ restaurant: restaurant._id }).sort({ order: 1 });
  const products = await Product.find({ restaurant: restaurant._id, isAvailable: true }).sort({ name: 1 });

  const menu = categories.map((cat) => ({
    category: { _id: cat._id, name: cat.name },
    products: products
      .filter((p) => String(p.category) === String(cat._id))
      .map((p) => ({
        _id: p._id,
        name: p.name,
        description: p.description,
        price: p.price,
        image: p.image,
      })),
  }));

  res.status(200).json({ success: true, data: { restaurant, menu } });
});

module.exports = { listPublicRestaurants, getPublicRestaurant, getPublicMenu };
