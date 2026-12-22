const Review = require('../models/Review');
const Claim = require('../models/Claim');
const Order = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// POST /api/v1/client/reviews
const createReview = asyncHandler(async (req, res) => {
  const { orderId, rating, comment } = req.body;
  const order = await Order.findOne({ _id: orderId, client: req.user._id, status: 'delivered' });
  if (!order) throw new ApiError(400, 'Commande introuvable ou non livrée', 'INVALID_ORDER');

  const existing = await Review.findOne({ order: orderId });
  if (existing) throw new ApiError(400, 'Avis déjà soumis', 'ALREADY_REVIEWED');

  const review = await Review.create({
    order: orderId, restaurant: order.restaurant, client: req.user._id, rating, comment
  });
  res.status(201).json({ success: true, message: 'Avis créé', data: { review } });
});

// POST /api/v1/client/claims
const createClaim = asyncHandler(async (req, res) => {
  const { orderId, subject, message } = req.body;
  if (!orderId) throw new ApiError(400, 'Commande obligatoire', 'MISSING_ORDER');

  const order = await Order.findOne({ _id: orderId, client: req.user._id });
  if (!order) throw new ApiError(404, 'Commande introuvable', 'INVALID_ORDER');

  const claim = await Claim.create({ order: orderId, client: req.user._id, subject, message });
  res.status(201).json({ success: true, message: 'Réclamation envoyée', data: { claim } });
});

// GET /api/v1/admin/claims
const getAllClaims = asyncHandler(async (req, res) => {
  const claims = await Claim.find().populate('client', 'firstName lastName email').populate('order', 'orderNumber').sort({ createdAt: -1 });
  res.status(200).json({ success: true, data: { claims } });
});

// PUT /api/v1/admin/claims/:id
const updateClaim = asyncHandler(async (req, res) => {
  const allowedStatuses = ['open', 'in_progress', 'resolved', 'closed'];
  if (!allowedStatuses.includes(req.body.status)) {
    throw new ApiError(400, 'Statut de réclamation invalide', 'INVALID_STATUS');
  }

  const claim = await Claim.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status, response: req.body.response },
    { new: true, runValidators: true }
  );
  if (!claim) throw new ApiError(404, 'Réclamation introuvable', 'NOT_FOUND');

  res.status(200).json({ success: true, message: 'Réclamation mise à jour', data: { claim } });
});

// DELETE /api/v1/admin/claims/:id
const deleteClaim = asyncHandler(async (req, res) => {
  const claim = await Claim.findByIdAndDelete(req.params.id);
  if (!claim) throw new ApiError(404, 'Réclamation introuvable', 'NOT_FOUND');

  res.status(200).json({ success: true, message: 'Réclamation supprimée' });
});

// GET /api/v1/owner/reviews
const getOwnerReviews = asyncHandler(async (req, res) => {
  const restaurants = await Restaurant.find({ owner: req.user._id }).select('_id');
  const restoIds = restaurants.map(r => r._id);
  const reviews = await Review.find({ restaurant: { $in: restoIds } })
    .populate('client', 'firstName lastName')
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, data: { reviews } });
});

module.exports = { 
  createReview, 
  createClaim, 
  getAllClaims, 
  updateClaim, 
  deleteClaim,
  getOwnerReviews 
};
