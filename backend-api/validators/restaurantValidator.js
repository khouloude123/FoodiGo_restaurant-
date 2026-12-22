// =====================================================
// FoodiGo — validators/restaurantValidator.js
// =====================================================

const { body } = require('express-validator');

const createRestaurantValidator = [
  body('name').trim().notEmpty().withMessage('Nom du restaurant requis'),
  body('description').optional().isString(),
  body('phone').optional().isString(),
  body('address.street').optional().isString(),
  body('address.city').optional().isString(),
  body('address.zip').optional().isString(),
  body('deliveryFee').optional().isNumeric().withMessage('Frais de livraison invalides'),
];

const updateRestaurantValidator = [
  body('name').optional().trim().notEmpty().withMessage('Nom invalide'),
  body('description').optional().isString(),
  body('phone').optional().isString(),
  body('address.street').optional().isString(),
  body('address.city').optional().isString(),
  body('address.zip').optional().isString(),
  body('deliveryFee').optional().isNumeric(),
];

const adminActionValidator = [
  body('reason').optional().isString(),
];

module.exports = {
  createRestaurantValidator,
  updateRestaurantValidator,
  adminActionValidator,
};
