const Category = require('../models/Category');
const Restaurant = require('../models/Restaurant');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

const assertRestaurantOwner = async (restoId, userId) => {
  const restaurant = await Restaurant.findOne({ _id: restoId, owner: userId });
  if (!restaurant) throw new ApiError(404, 'Restaurant introuvable ou non autorise', 'NOT_FOUND');
  return restaurant;
};

// POST /api/v1/owner/restaurants/:restoId/categories
const createCategory = asyncHandler(async (req, res) => {
  const { restoId } = req.params;
  await assertRestaurantOwner(restoId, req.user._id);

  const { name, order } = req.body;
  const category = await Category.create({ restaurant: restoId, name, order: order || 0 });

  res.status(201).json({ success: true, message: 'Categorie creee', data: { category } });
});

// GET /api/v1/owner/restaurants/:restoId/categories
const getCategories = asyncHandler(async (req, res) => {
  const { restoId } = req.params;
  await assertRestaurantOwner(restoId, req.user._id);

  const categories = await Category.find({ restaurant: restoId }).sort({ order: 1, createdAt: 1 });
  res.status(200).json({ success: true, data: { categories, count: categories.length } });
});

// PUT /api/v1/owner/categories/:id
const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Categorie introuvable', 'NOT_FOUND');

  await assertRestaurantOwner(category.restaurant, req.user._id);

  if (req.body.name !== undefined) category.name = req.body.name;
  if (req.body.order !== undefined) category.order = req.body.order;

  await category.save();
  res.status(200).json({ success: true, message: 'Categorie mise a jour', data: { category } });
});

// DELETE /api/v1/owner/categories/:id
const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Categorie introuvable', 'NOT_FOUND');

  await assertRestaurantOwner(category.restaurant, req.user._id);

  const productCount = await Product.countDocuments({ category: category._id });
  if (productCount > 0) {
    throw new ApiError(400, 'Impossible : la categorie contient des produits', 'CATEGORY_NOT_EMPTY');
  }

  await category.deleteOne();
  res.status(200).json({ success: true, message: 'Categorie supprimee' });
});

module.exports = { createCategory, getCategories, updateCategory, deleteCategory };
