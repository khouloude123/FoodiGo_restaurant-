// =====================================================
// FoodiGo — routes/authRoutes.js
// Base : /api/v1/auth
// =====================================================

const express = require('express');
const router = express.Router();

const {
  register,
  login,
  resendActivation,
  activateAccount,
  requestPasswordReset,
  resetPassword,
  me,
  updateMe,
  updatePassword,
} = require('../controllers/authController');

const { protect, checkActive } = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const {
  registerValidator,
  loginValidator,
  forgotPasswordValidator,
  resendActivationValidator,
  resetPasswordValidator,
  updateMeValidator,
  updatePasswordValidator,
} = require('../validators/authValidator');

// Routes publiques
router.post('/register', registerValidator, validate, register);
router.post('/login', loginValidator, validate, login);
router.post('/resend-activation', resendActivationValidator, validate, resendActivation);
router.get('/activate/:token', activateAccount);
router.post('/forgot-password', forgotPasswordValidator, validate, requestPasswordReset);
router.post('/reset-password', resetPasswordValidator, validate, resetPassword);

// Routes protégées
router.get('/me', protect, checkActive, me);
router.put('/me', protect, checkActive, updateMeValidator, validate, updateMe);
router.put('/password', protect, checkActive, updatePasswordValidator, validate, updatePassword);

module.exports = router;
