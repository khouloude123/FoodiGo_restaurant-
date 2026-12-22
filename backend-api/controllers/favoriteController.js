const mongoose = require('mongoose');
const Favorite = require('../models/Favorite');
const Restaurant = require('../models/Restaurant');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { RESTAURANT_STATUS } = require('../utils/constants');

const restaurantFields = 'name slug logo description isOpen rating deliveryFee';

const getMyFavorites = asyncHandler(async (req, res) => {
  const favorites = await Favorite.find({ client: req.user._id })
    .sort({ createdAt: -1 })
    .populate('restaurant', restaurantFields);

  res.status(200).json({
    success: true,
    data: {
      favorites: favorites.filter((favorite) => favorite.restaurant),
    },
  });
});

const addFavorite = asyncHandler(async (req, res) => {
  const { restaurantId } = req.params;
  if (!mongoose.isValidObjectId(restaurantId)) {
    throw new ApiError(400, 'Identifiant de restaurant invalide', 'INVALID_ID');
  }

  const restaurant = await Restaurant.findOne({
    _id: restaurantId,
    status: RESTAURANT_STATUS.ACTIVE,
  }).select('_id');
  if (!restaurant) throw new ApiError(404, 'Restaurant introuvable', 'NOT_FOUND');

  const favorite = await Favorite.findOneAndUpdate(
    { client: req.user._id, restaurant: restaurantId },
    { $setOnInsert: { client: req.user._id, restaurant: restaurantId } },
    { new: true, upsert: true },
  ).populate('restaurant', restaurantFields);

  res.status(201).json({ success: true, data: { favorite } });
});

const removeFavorite = asyncHandler(async (req, res) => {
  const { restaurantId } = req.params;
  if (!mongoose.isValidObjectId(restaurantId)) {
    throw new ApiError(400, 'Identifiant de restaurant invalide', 'INVALID_ID');
  }

  const result = await Favorite.deleteOne({
    client: req.user._id,
    restaurant: restaurantId,
  });

  res.status(200).json({
    success: true,
    data: { removed: result.deletedCount > 0 },
  });
});

module.exports = { getMyFavorites, addFavorite, removeFavorite };
