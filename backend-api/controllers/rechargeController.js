const mongoose = require('mongoose');
const RechargeRequest = require('../models/RechargeRequest');
const Restaurant = require('../models/Restaurant');
const Wallet = require('../models/Wallet');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { roundMoney } = require('../utils/finance');
const { notifySuperAdmins, createNotification } = require('../services/notificationService');
const { NOTIFICATION_TYPE } = require('../utils/constants');

const createRechargeRequest = asyncHandler(async (req, res) => {
  const amount = Number(req.body.amount);
  if (!Number.isFinite(amount) || amount <= 0 || Math.abs(amount - roundMoney(amount)) > 1e-9) {
    throw new ApiError(400, 'Montant invalide (maximum 3 decimales)', 'INVALID_AMOUNT');
  }
  if (!mongoose.isValidObjectId(req.body.restaurantId)) {
    throw new ApiError(400, 'Restaurant invalide', 'INVALID_RESTAURANT');
  }
  const restaurant = await Restaurant.findOne({ _id: req.body.restaurantId, owner: req.user._id });
  if (!restaurant) throw new ApiError(404, 'Restaurant introuvable ou non autorise', 'NOT_FOUND');

  const request = await RechargeRequest.create({
    restaurant: restaurant._id,
    owner: req.user._id,
    amount: roundMoney(amount),
    note: typeof req.body.note === 'string' ? req.body.note.trim().slice(0, 300) : '',
  });
  notifySuperAdmins({
    type: NOTIFICATION_TYPE.WALLET_RECHARGE_REQUEST,
    title: 'Demande de recharge',
    message: `${restaurant.name} demande une recharge de ${request.amount.toFixed(3)} DT`,
    data: { rechargeRequestId: request._id, restaurantId: restaurant._id },
  }).catch((error) => console.error('notification:', error.message));
  res.status(201).json({ success: true, message: 'Demande de recharge envoyee a l’administration', data: { request } });
});

const getOwnerRechargeRequests = asyncHandler(async (req, res) => {
  const requests = await RechargeRequest.find({ owner: req.user._id })
    .populate('restaurant', 'name')
    .populate('decidedBy', 'firstName lastName')
    .sort({ createdAt: -1 });
  res.json({ success: true, data: { requests } });
});

const getAdminRechargeRequests = asyncHandler(async (req, res) => {
  const filter = {};
  if (['pending', 'processing', 'approved', 'rejected'].includes(req.query.status)) filter.status = req.query.status;
  const requests = await RechargeRequest.find(filter)
    .populate('restaurant', 'name')
    .populate('owner', 'firstName lastName email')
    .populate('decidedBy', 'firstName lastName')
    .populate('paymentVerifiedBy', 'firstName lastName')
    .sort({ createdAt: -1 })
    .limit(200);
  res.json({ success: true, data: { requests } });
});

const approveRechargeRequest = asyncHandler(async (req, res) => {
  if (req.body.paymentVerified !== true) {
    throw new ApiError(400, 'Confirmez que le paiement a ete recu et verifie', 'PAYMENT_NOT_VERIFIED');
  }
  const paymentReference = typeof req.body.paymentReference === 'string' ? req.body.paymentReference.trim() : '';
  if (paymentReference.length < 3 || paymentReference.length > 120) {
    throw new ApiError(400, 'Une reference de paiement valide est obligatoire', 'INVALID_PAYMENT_REFERENCE');
  }

  let request = await RechargeRequest.findOneAndUpdate(
    { _id: req.params.id, status: 'pending' },
    {
      $set: {
        status: 'processing',
        paymentReference,
        paymentVerifiedBy: req.user._id,
        paymentVerifiedAt: new Date(),
        decidedBy: req.user._id,
        decidedAt: new Date(),
      },
    },
    { new: true, runValidators: true }
  );
  if (!request) {
    request = await RechargeRequest.findById(req.params.id);
    if (!request) throw new ApiError(404, 'Demande de recharge introuvable', 'NOT_FOUND');
    if (request.status === 'approved') {
      return res.json({ success: true, message: 'Demande deja approuvee', data: { request } });
    }
    if (request.status !== 'processing' || request.paymentReference !== paymentReference) {
      throw new ApiError(409, 'Cette demande a deja ete traitee ou est en cours de traitement', 'RECHARGE_REQUEST_CONFLICT');
    }
  }

  let wallet;
  try {
    wallet = await Wallet.findOneAndUpdate(
      { restaurant: request.restaurant },
      { $setOnInsert: { restaurant: request.restaurant } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
    wallet = await Wallet.findOne({ restaurant: request.restaurant });
    if (!wallet) throw error;
  }

  await Wallet.updateOne(
    { _id: wallet._id, transactions: { $not: { $elemMatch: { rechargeRequestId: request._id } } } },
    {
      $inc: { balance: request.amount },
      $push: {
        transactions: {
          type: 'credit',
          amount: request.amount,
          description: `Recharge approuvee - demande ${request._id}`,
          rechargeRequestId: request._id,
          paymentReference,
          status: 'completed',
        },
      },
    }
  );

  request = await RechargeRequest.findOneAndUpdate(
    { _id: request._id, status: 'processing', paymentReference },
    { $set: { status: 'approved' } },
    { new: true }
  );
  if (!request) throw new ApiError(409, 'Le credit est enregistre mais la demande doit etre re-verifiee', 'RECHARGE_FINALIZATION_REQUIRED');
  await createNotification({
    recipient: request.owner,
    type: NOTIFICATION_TYPE.WALLET_RECHARGE_APPROVED,
    title: 'Recharge approuvee',
    message: `Votre wallet ${request.amount.toFixed(3)} DT a ete credite`,
    data: { rechargeRequestId: request._id, restaurantId: request.restaurant },
  });
  res.json({ success: true, message: 'Paiement verifie; wallet credite', data: { request } });
});

const rejectRechargeRequest = asyncHandler(async (req, res) => {
  const reason = typeof req.body.reason === 'string' ? req.body.reason.trim() : '';
  if (reason.length < 3 || reason.length > 500) {
    throw new ApiError(400, 'Un motif de refus est obligatoire', 'INVALID_REJECTION_REASON');
  }
  const request = await RechargeRequest.findOneAndUpdate(
    { _id: req.params.id, status: 'pending' },
    { $set: { status: 'rejected', rejectionReason: reason, decidedBy: req.user._id, decidedAt: new Date() } },
    { new: true }
  );
  if (!request) {
    const existing = await RechargeRequest.findById(req.params.id);
    if (!existing) throw new ApiError(404, 'Demande de recharge introuvable', 'NOT_FOUND');
    throw new ApiError(409, 'Cette demande a deja ete traitee ou est en cours de traitement', 'RECHARGE_REQUEST_CONFLICT');
  }
  await createNotification({
    recipient: request.owner,
    type: NOTIFICATION_TYPE.WALLET_RECHARGE_REJECTED,
    title: 'Recharge refusee',
    message: `Votre demande de ${request.amount.toFixed(3)} DT a ete refusee: ${reason}`,
    data: { rechargeRequestId: request._id, restaurantId: request.restaurant },
  });
  res.json({ success: true, message: 'Demande de recharge refusee', data: { request } });
});

module.exports = {
  createRechargeRequest,
  getOwnerRechargeRequests,
  getAdminRechargeRequests,
  approveRechargeRequest,
  rejectRechargeRequest,
};
