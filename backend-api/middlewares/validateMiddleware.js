// =====================================================
// FoodiGo — middlewares/validateMiddleware.js
// Exécute les validateurs et renvoie les erreurs
// =====================================================

const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  const messages = errors.array().map((e) => `${e.path}: ${e.msg}`);
  next(new ApiError(422, messages.join(' | '), 'VALIDATION_ERROR'));
};

module.exports = validate;
