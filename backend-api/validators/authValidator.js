// =====================================================
// FoodiGo — validators/authValidator.js
// =====================================================

const { body } = require('express-validator');

const registerValidator = [
  body('firstName').trim().notEmpty().withMessage('Prénom requis'),
  body('lastName').trim().notEmpty().withMessage('Nom requis'),
  body('email').isEmail().withMessage('Email invalide').normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Mot de passe : minimum 6 caractères'),
  body('phone').optional().isString(),
];

const loginValidator = [
  body('email').isEmail().withMessage('Email invalide').normalizeEmail(),
  body('password').notEmpty().withMessage('Mot de passe requis'),
];

const forgotPasswordValidator = [
  body('email').isEmail().withMessage('Email invalide').normalizeEmail(),
];

const resendActivationValidator = [
  body('email').isEmail().withMessage('Email invalide').normalizeEmail(),
];

const resetPasswordValidator = [
  body('email').isEmail().withMessage('Email invalide').normalizeEmail(),
  body('code')
    .isLength({ min: 6, max: 6 })
    .isNumeric()
    .withMessage('Le code doit contenir 6 chiffres'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('Nouveau mot de passe : minimum 6 caractères'),
];

const updateMeValidator = [
  body('firstName').optional().trim().notEmpty().withMessage('Prénom invalide'),
  body('lastName').optional().trim().notEmpty().withMessage('Nom invalide'),
  body('phone').optional().isString(),
  body('avatar').optional().isString(),
  body('addresses').optional().isArray().withMessage('Adresses invalides'),
  body('addresses.*.label').optional().isString().trim().isLength({ max: 40 }).withMessage('Libellé invalide'),
  body('addresses.*.street').trim().notEmpty().withMessage('Rue requise'),
  body('addresses.*.city').trim().notEmpty().withMessage('Ville requise'),
  body('addresses.*.zip').optional().isString(),
  body('addresses.*.phone').optional().isString(),
];

const updatePasswordValidator = [
  body('currentPassword').notEmpty().withMessage('Mot de passe actuel requis'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('Nouveau mot de passe : minimum 6 caractères'),
];

module.exports = {
  registerValidator,
  loginValidator,
  forgotPasswordValidator,
  resendActivationValidator,
  resetPasswordValidator,
  updateMeValidator,
  updatePasswordValidator,
};
