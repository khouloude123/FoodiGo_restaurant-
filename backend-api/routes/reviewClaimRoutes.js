const express = require('express');
const router = express.Router();
const { 
  createReview, 
  createClaim, 
  getAllClaims, 
  updateClaim, 
  deleteClaim,
  getOwnerReviews 
} = require('../controllers/reviewClaimController');
const { protect, authorize, checkActive } = require('../middlewares/authMiddleware');
const { ROLES } = require('../utils/constants');

// Toutes les routes necessitent une authentification
router.use(protect, checkActive);

// Client
router.post('/reviews', authorize(ROLES.CLIENT), createReview);
router.post('/claims', authorize(ROLES.CLIENT), createClaim);

// Restaurant
router.get('/owner/reviews', authorize(ROLES.RESTAURANT_OWNER), getOwnerReviews);

// Admin
router.get('/claims', authorize(ROLES.SUPER_ADMIN), getAllClaims);
router.put('/claims/:id', authorize(ROLES.SUPER_ADMIN), updateClaim);
router.delete('/claims/:id', authorize(ROLES.SUPER_ADMIN), deleteClaim);

module.exports = router;
