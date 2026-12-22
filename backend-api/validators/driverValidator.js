const { body } = require('express-validator');

const createDriverValidator = [
  body('firstName').trim().notEmpty().withMessage('Prenom requis'),
  body('lastName').trim().notEmpty().withMessage('Nom requis'),
  body('email').isEmail().withMessage('Email invalide').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Mot de passe : min 6'),
  body('phone').optional().isString(),
  body('cin').trim().notEmpty().withMessage('CIN requis'),
  body('vehicleType').isIn(['moto', 'scooter', 'bike', 'car']).withMessage('Vehicule invalide'),
  body('vehicleInfo.plate').optional().isString(),
  body('vehicleInfo.model').optional().isString(),
];

module.exports = { createDriverValidator };
