const Product = require('../models/Product');
const Category = require('../models/Category');
const Restaurant = require('../models/Restaurant');
const asyncHandler = require('../utils/asyncHandler');
const { deleteFile } = require('../utils/fileHelper');
const ApiError = require('../utils/ApiError');

const assertRestaurantOwner = async (restoId, userId) => {
  const restaurant = await Restaurant.findOne({ _id: restoId, owner: userId });
  if (!restaurant) throw new ApiError(404, 'Restaurant introuvable ou non autorise', 'NOT_FOUND');
  return restaurant;
};

const assertProductOwner = async (product, userId) => {
  await assertRestaurantOwner(product.restaurant, userId);
};

// POST /api/v1/owner/restaurants/:restoId/products
const createProduct = asyncHandler(async (req, res) => {
  const { restoId } = req.params;
  await assertRestaurantOwner(restoId, req.user._id);

  const { name, description, price, category, isAvailable } = req.body;

  const cat = await Category.findOne({ _id: category, restaurant: restoId });
  if (!cat) throw new ApiError(400, 'Categorie invalide pour ce restaurant', 'INVALID_CATEGORY');

  const image = req.file ? `/uploads/${req.file.filename}` : null;

  const product = await Product.create({
    restaurant: restoId,
    category,
    name,
    description,
    price,
    image,
    isAvailable: isAvailable !== undefined ? isAvailable : true,
  });

  res.status(201).json({ success: true, message: 'Produit cree', data: { product } });
});

// GET /api/v1/owner/restaurants/:restoId/products
const getProducts = asyncHandler(async (req, res) => {
  const { restoId } = req.params;
  await assertRestaurantOwner(restoId, req.user._id);

  const filter = { restaurant: restoId };
  if (req.query.category) filter.category = req.query.category;

  const products = await Product.find(filter).populate('category', 'name').sort({ createdAt: -1 });
  res.status(200).json({ success: true, data: { products, count: products.length } });
});

// PUT /api/v1/owner/products/:id
const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Produit introuvable', 'NOT_FOUND');

  await assertProductOwner(product, req.user._id);

  const allowed = ['name', 'description', 'price', 'category', 'isAvailable'];
  allowed.forEach((k) => {
    if (req.body[k] !== undefined) product[k] = req.body[k];
  });
  if (req.body.category !== undefined) {
    const category = await Category.findOne({ _id: req.body.category, restaurant: product.restaurant });
    if (!category) throw new ApiError(400, 'Categorie invalide pour ce restaurant', 'INVALID_CATEGORY');
  }

  if (req.file) product.image = `/uploads/${req.file.filename}`;

  await product.save();
  res.status(200).json({ success: true, message: 'Produit mis a jour', data: { product } });
});

// DELETE /api/v1/owner/products/:id
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Produit introuvable', 'NOT_FOUND');

  await assertProductOwner(product, req.user._id);

  deleteFile(product.image);
  await product.deleteOne();
  res.status(200).json({ success: true, message: 'Produit supprime' });
});

// PATCH /api/v1/owner/products/:id/availability
const toggleAvailability = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Produit introuvable', 'NOT_FOUND');

  await assertProductOwner(product, req.user._id);

  product.isAvailable = !product.isAvailable;
  await product.save();

  res.status(200).json({
    success: true,
    message: `Produit ${product.isAvailable ? 'disponible' : 'indisponible'}`,
    data: { product },
  });
});

module.exports = { createProduct, getProducts, updateProduct, deleteProduct, toggleAvailability };

