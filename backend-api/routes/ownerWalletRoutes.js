const express = require('express');
const router = express.Router();

const { getWallet, getTransactions, requestWithdraw } = require('../controllers/walletController');
const { getPromotions, createPromotion, updatePromotion, deletePromotion } = require('../controllers/promotionController');
const { getOwnerFinance } = require('../controllers/ownerFinanceController');
const { createRechargeRequest, getOwnerRechargeRequests } = require('../controllers/rechargeController');

const { protect, authorize, checkActive } = require('../middlewares/authMiddleware');
const { ROLES } = require('../utils/constants');

router.use(protect, checkActive, authorize(ROLES.RESTAURANT_OWNER));

// Wallet
router.get('/wallet', getWallet);
router.get('/wallet/transactions', getTransactions);
router.post('/wallet/withdraw', requestWithdraw);
router.get('/wallet/recharges', getOwnerRechargeRequests);
router.post('/wallet/recharges', createRechargeRequest);
router.get('/finance', getOwnerFinance);

// Promotions
router.get('/promotions', getPromotions);
router.post('/promotions', createPromotion);
router.put('/promotions/:id', updatePromotion);
router.delete('/promotions/:id', deletePromotion);

module.exports = router;
