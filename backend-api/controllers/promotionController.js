const Promotion = require('../models/Promotion');
const Restaurant = require('../models/Restaurant');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// GET /api/v1/owner/promotions
const getPromotions = asyncHandler(async (req, res) => {
  const restaurants = await Restaurant.find({ owner: req.user._id }).select('_id');
  const restoIds = restaurants.map(r => r._id);
  
  const promotions = await Promotion.find({ restaurant: { $in: restoIds } })
    .populate('restaurant', 'name')
    .sort({ createdAt: -1 });
  
  res.status(200).json({ success: true, data: { promotions } });
});

// POST /api/v1/owner/promotions
const createPromotion = asyncHandler(async (req, res) => {
  const { restaurantId, code, description, discountType, discountValue, minOrderAmount, maxUses, startDate, endDate } = req.body;
  
  // Vérifier que le restaurant appartient à l'owner
  const resto = await Restaurant.findOne({ _id: restaurantId, owner: req.user._id });
  if (!resto) throw new ApiError(404, 'Restaurant introuvable', 'NOT_FOUND');
  
  const promotion = await Promotion.create({
    restaurant: restaurantId,
    code: code.toUpperCase(),
    description,
    discountType,
    discountValue,
    minOrderAmount: minOrderAmount || 0,
    maxUses: maxUses || null,
    startDate: startDate || new Date(),
    endDate
  });
  
  res.status(201).json({ success: true, message: 'Promotion créée', data: { promotion } });
});

// PUT /api/v1/owner/promotions/:id
const updatePromotion = asyncHandler(async (req, res) => {
  const promotion = await Promotion.findById(req.params.id);
  if (!promotion) throw new ApiError(404, 'Promotion introuvable', 'NOT_FOUND');
  
  const resto = await Restaurant.findOne({ _id: promotion.restaurant, owner: req.user._id });
  if (!resto) throw new ApiError(403, 'Non autorisé', 'FORBIDDEN');
  
  const allowed = ['code', 'description', 'discountType', 'discountValue', 'minOrderAmount', 'maxUses', 'startDate', 'endDate', 'isActive'];
  allowed.forEach(k => { if (req.body[k] !== undefined) promotion[k] = req.body[k]; });
  if (promotion.code) promotion.code = promotion.code.toUpperCase();
  
  await promotion.save();
  res.status(200).json({ success: true, message: 'Promotion mise à jour', data: { promotion } });
});

// DELETE /api/v1/owner/promotions/:id
const deletePromotion = asyncHandler(async (req, res) => {
  const promotion = await Promotion.findById(req.params.id);
  if (!promotion) throw new ApiError(404, 'Promotion introuvable', 'NOT_FOUND');
  
  const resto = await Restaurant.findOne({ _id: promotion.restaurant, owner: req.user._id });
  if (!resto) throw new ApiError(403, 'Non autorisé', 'FORBIDDEN');
  
  await promotion.deleteOne();
  res.status(200).json({ success: true, message: 'Promotion supprimée' });
});

module.exports = { getPromotions, createPromotion, updatePromotion, deletePromotion };
