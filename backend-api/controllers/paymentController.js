const Order = require('../models/Order');
const Payment = require('../models/Payment');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { createCheckout, verifyCheckout } = require('../services/paymeeService');
const { PAYMENT_METHOD, PAYMENT_STATUS, ORDER_STATUS } = require('../utils/constants');

const createPaymeeCheckout = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.orderId, client: req.user._id });
  if (!order) throw new ApiError(404, 'Commande introuvable', 'NOT_FOUND');
  if (order.paymentMethod !== PAYMENT_METHOD.ONLINE) throw new ApiError(400, 'Cette commande n’utilise pas le paiement en ligne', 'INVALID_PAYMENT_METHOD');
  if ([ORDER_STATUS.CANCELLED, ORDER_STATUS.REJECTED].includes(order.status)) throw new ApiError(400, 'Cette commande ne peut plus etre payee', 'ORDER_NOT_PAYABLE');
  if (order.paymentStatus === PAYMENT_STATUS.PAID) throw new ApiError(409, 'Cette commande est deja payee', 'ALREADY_PAID');

  let existing = await Payment.findOne({ order: order._id });
  if (existing?.status === 'pending' && existing.paymentUrl) {
    return res.status(200).json({ success: true, data: { paymentId: existing._id, paymentUrl: existing.paymentUrl } });
  }
  if (existing && existing.status !== 'failed') {
    throw new ApiError(409, 'Une demande de paiement est deja en cours', 'PAYMENT_IN_PROGRESS');
  }

  let payment;
  if (existing) {
    payment = await Payment.findOneAndUpdate(
      { _id: existing._id, status: 'failed' },
      { $set: { status: 'processing', amount: order.total, paymentUrl: null }, $unset: { providerToken: 1 } },
      { new: true }
    );
    if (!payment) throw new ApiError(409, 'Une demande de paiement est deja en cours', 'PAYMENT_IN_PROGRESS');
  } else {
    try {
      payment = await Payment.create({
        order: order._id,
        provider: 'paymee',
        amount: order.total,
        status: 'processing',
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      existing = await Payment.findOne({ order: order._id });
      if (existing?.status === 'pending' && existing.paymentUrl) {
        return res.status(200).json({ success: true, data: { paymentId: existing._id, paymentUrl: existing.paymentUrl } });
      }
      throw new ApiError(409, 'Une demande de paiement est deja en cours', 'PAYMENT_IN_PROGRESS');
    }
  }

  try {
    const checkout = await createCheckout({ order, user: req.user });
    payment.providerToken = checkout.token;
    payment.paymentUrl = checkout.paymentUrl;
    payment.status = 'pending';
    await payment.save();
    order.paymentProvider = 'paymee';
    order.paymentProviderReference = checkout.token;
    await order.save();

    res.status(201).json({
      success: true,
      message: 'Paiement Paymee initialise',
      data: { paymentId: payment._id, paymentUrl: payment.paymentUrl },
    });
  } catch (error) {
    payment.status = 'failed';
    await payment.save();
    throw error;
  }
});

const verifyPayment = async (payment) => {
  if (payment.status !== 'paid') {
    if (payment.status !== 'pending') return false;
    const paid = await verifyCheckout(payment.providerToken, payment.amount);
    if (!paid) return false;

    payment.status = 'paid';
    payment.verifiedAt = payment.verifiedAt || new Date();
    await payment.save();
  }
  await Order.updateOne(
    { _id: payment.order, paymentStatus: { $ne: PAYMENT_STATUS.PAID } },
    { $set: { paymentStatus: PAYMENT_STATUS.PAID } }
  );
  return true;
};

const verifyMyPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({ _id: req.params.paymentId })
    .populate({ path: 'order', select: 'client status paymentStatus' });
  if (!payment || !payment.order || String(payment.order.client) !== String(req.user._id)) {
    throw new ApiError(404, 'Paiement introuvable', 'NOT_FOUND');
  }
  const paid = await verifyPayment(payment);
  res.status(paid ? 200 : 202).json({
    success: true,
    data: { status: paid ? 'paid' : payment.status, orderPaymentStatus: paid ? PAYMENT_STATUS.PAID : payment.order.paymentStatus },
  });
});

const paymeeWebhook = asyncHandler(async (req, res) => {
  const token = req.body.token;
  if (!token || typeof token !== 'string') throw new ApiError(400, 'Token Paymee manquant', 'MISSING_PAYMENT_TOKEN');

  const payment = await Payment.findOne({ providerToken: token });
  if (!payment) throw new ApiError(404, 'Paiement introuvable', 'NOT_FOUND');

  await verifyPayment(payment);
  res.status(200).json({ success: true });
});

module.exports = { createPaymeeCheckout, verifyMyPayment, paymeeWebhook };
