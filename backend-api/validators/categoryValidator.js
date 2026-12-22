const { body } = require('express-validator');

const createCategoryValidator = [
  body('name').trim().notEmpty().withMessage('Nom de la categorie requis'),
  body('order').optional().isNumeric().withMessage('Ordre doit etre numerique'),
];

const updateCategoryValidator = [
  body('name').optional().trim().notEmpty().withMessage('Nom invalide'),
  body('order').optional().isNumeric(),
];

module.exports = { createCategoryValidator, updateCategoryValidator };
