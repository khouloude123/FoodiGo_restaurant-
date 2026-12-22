const express = require('express');
const { protect, authorize, checkActive } = require('../middlewares/authMiddleware');
const { ROLES } = require('../utils/constants');
const { createPaymeeCheckout, verifyMyPayment, paymeeWebhook } = require('../controllers/paymentController');

const router = express.Router();
router.post('/paymee/webhook', paymeeWebhook);
router.use(protect, checkActive, authorize(ROLES.CLIENT));
router.post('/orders/:orderId/paymee', createPaymeeCheckout);
router.get('/:paymentId/verify', verifyMyPayment);

module.exports = router;
