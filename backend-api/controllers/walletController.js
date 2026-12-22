const Wallet = require('../models/Wallet');
const Restaurant = require('../models/Restaurant');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// GET /api/v1/owner/wallet
const getWallet = asyncHandler(async (req, res) => {
  const restaurants = await Restaurant.find({ owner: req.user._id }).select('_id');
  const restoIds = restaurants.map(r => r._id);
  
  let wallets = await Wallet.find({ restaurant: { $in: restoIds } }).populate('restaurant', 'name');
  
  // Créer un wallet si n'existe pas pour chaque resto
  for (const resto of restaurants) {
    if (!wallets.find(w => w.restaurant._id.toString() === resto._id.toString())) {
      const newWallet = await Wallet.create({ restaurant: resto._id });
      wallets.push(newWallet);
    }
  }
  
  res.status(200).json({ success: true, data: { wallets } });
});

// GET /api/v1/owner/wallet/transactions
const getTransactions = asyncHandler(async (req, res) => {
  const restaurants = await Restaurant.find({ owner: req.user._id }).select('_id');
  const restoIds = restaurants.map(r => r._id);
  
  const wallets = await Wallet.find({ restaurant: { $in: restoIds } });
  const allTransactions = wallets.flatMap(w => w.transactions.map(t => ({ ...t.toObject(), restaurantId: w.restaurant })));
  
  allTransactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  
  res.status(200).json({ success: true, data: { transactions: allTransactions } });
});

// POST /api/v1/owner/wallet/withdraw
const requestWithdraw = asyncHandler(async (req, res) => {
  const amount = Number(req.body.amount);
  if (!Number.isFinite(amount) || amount <= 0) throw new ApiError(400, 'Montant invalide', 'INVALID_AMOUNT');
  
  const restaurants = await Restaurant.find({ owner: req.user._id }).select('_id');
  const restoIds = restaurants.map(r => r._id);
  
  const wallet = await Wallet.findOneAndUpdate(
    { restaurant: { $in: restoIds }, balance: { $gte: amount } },
    {
      $inc: { balance: -amount },
      $push: {
        transactions: {
          type: 'debit',
          amount,
          description: 'Demande de retrait',
          status: 'pending',
        },
      },
    },
    { new: true }
  );
  if (!wallet) throw new ApiError(400, 'Solde insuffisant ou aucun wallet trouvé', 'INSUFFICIENT_BALANCE');
  
  res.status(200).json({ success: true, message: 'Demande de retrait envoyée', data: { wallet } });
});

module.exports = { getWallet, getTransactions, requestWithdraw };
