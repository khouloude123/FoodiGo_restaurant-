const Commission = require('../models/Commission');
const Order = require('../models/Order');
const PlatformSettings = require('../models/PlatformSettings');
const Wallet = require('../models/Wallet');
const { calculateSettlement } = require('../utils/finance');

const settleDeliveredOrder = async (orderId) => {
  const order = await Order.findById(orderId);
  if (!order || order.status !== 'delivered' || order.paymentStatus !== 'paid') return null;

  let settings = await PlatformSettings.findOne({ key: 'platform' });
  if (!settings) settings = await PlatformSettings.create({ key: 'platform' });

  const settlement = calculateSettlement(order.subtotal, settings.commissionRate);
  let commission;
  try {
    commission = await Commission.findOneAndUpdate(
      { order: order._id },
      { $setOnInsert: { order: order._id, restaurant: order.restaurant, ...settlement } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
    commission = await Commission.findOne({ order: order._id });
    if (!commission) throw error;
  }

  let wallet;
  try {
    wallet = await Wallet.findOneAndUpdate(
      { restaurant: order.restaurant },
      { $setOnInsert: { restaurant: order.restaurant } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
    wallet = await Wallet.findOne({ restaurant: order.restaurant });
    if (!wallet) throw error;
  }

  await Wallet.updateOne(
    { _id: wallet._id, transactions: { $not: { $elemMatch: { orderId: order._id, type: 'credit' } } } },
    {
      $inc: { balance: commission.restaurantEarnings, totalEarned: commission.restaurantEarnings },
      $push: {
        transactions: {
          type: 'credit',
          amount: commission.restaurantEarnings,
          description: `Revenu net commande ${order.orderNumber}`,
          orderId: order._id,
          status: 'completed',
        },
      },
    }
  );

  await Order.updateOne(
    { _id: order._id, commissionSettledAt: { $exists: false } },
    {
      $set: {
        commissionRate: commission.rate,
        platformCommission: commission.amount,
        restaurantEarnings: commission.restaurantEarnings,
        commissionSettledAt: commission.settledAt,
      },
    }
  );

  return commission;
};

module.exports = { settleDeliveredOrder };
