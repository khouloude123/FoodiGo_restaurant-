const { body } = require('express-validator');

const createProductValidator = [
  body('name').trim().notEmpty().withMessage('Nom du produit requis'),
  body('category').notEmpty().withMessage('Categorie requise'),
  body('price').isNumeric().withMessage('Prix invalide'),
  body('description').optional().isString(),
  body('isAvailable').optional().isBoolean(),
];

const updateProductValidator = [
  body('name').optional().trim().notEmpty(),
  body('category').optional().isString(),
  body('price').optional().isNumeric(),
  body('description').optional().isString(),
  body('isAvailable').optional().isBoolean(),
];

module.exports = { createProductValidator, updateProductValidator };
