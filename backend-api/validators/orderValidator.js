const { body } = require('express-validator');

const createOrderValidator = [
  body('restaurant').notEmpty().withMessage('Restaurant requis'),
  body('items').isArray({ min: 1 }).withMessage('Au moins 1 article requis'),
  body('items.*.product').notEmpty().withMessage('Produit requis'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantite invalide'),
  body('deliveryAddress.street').notEmpty().withMessage('Rue de livraison requise'),
  body('deliveryAddress.city').notEmpty().withMessage('Ville de livraison requise'),
  body('deliveryAddress.phone').optional().isString(),
  body('notes').optional().isString(),
];

module.exports = { createOrderValidator };
