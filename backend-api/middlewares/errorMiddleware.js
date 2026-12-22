// =====================================================
// FoodiGo — middlewares/errorMiddleware.js
// Gestion centralisée des erreurs
// =====================================================

const ApiError = require('../utils/ApiError');

// 404 handler (routes non trouvées)
const notFound = (req, res, next) => {
  next(new ApiError(404, `Route introuvable : ${req.method} ${req.originalUrl}`, 'ROUTE_NOT_FOUND'));
};

// Gestionnaire d'erreurs global
const errorHandler = (err, req, res, next) => {
  let error = err;

  // Erreur Mongoose : ObjectId invalide
  if (err.name === 'CastError') {
    error = new ApiError(400, `ID invalide : ${err.value}`, 'INVALID_ID');
  }

  // Erreur Mongoose : duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'champ';
    error = new ApiError(409, `Valeur déjà utilisée pour : ${field}`, 'DUPLICATE_KEY');
  }

  // Erreur Mongoose : validation
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    error = new ApiError(400, messages.join(' | '), 'VALIDATION_ERROR');
  }

  // Erreur JWT
  if (err.name === 'JsonWebTokenError') {
    error = new ApiError(401, 'Token invalide', 'INVALID_TOKEN');
  }
  if (err.name === 'TokenExpiredError') {
    error = new ApiError(401, 'Token expiré', 'TOKEN_EXPIRED');
  }

  const statusCode = error.statusCode || 500;
  const message = error.message || 'Erreur interne du serveur';

  // Log en dev
  if (process.env.NODE_ENV === 'development') {
    if (statusCode >= 500) console.error('❌', error);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code: error.code || 'SERVER_ERROR',
      message,
      ...(process.env.NODE_ENV === 'development' && statusCode >= 500
        ? { stack: error.stack }
        : {}),
    },
  });
};

module.exports = { notFound, errorHandler };
