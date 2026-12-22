// =====================================================
// FoodiGo — middlewares/authMiddleware.js
// protect / authorize / checkActive
// =====================================================

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { USER_STATUS } = require('../utils/constants');

// Vérifie le JWT et charge l'utilisateur
const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw new ApiError(401, 'Non authentifié : token manquant', 'NO_TOKEN');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    throw new ApiError(401, 'Token invalide ou expiré', 'INVALID_TOKEN');
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new ApiError(401, 'Utilisateur introuvable', 'USER_NOT_FOUND');
  }

  req.user = user;
  next();
});

// Vérifie le rôle
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Non authentifié', 'NO_USER'));
    }
    if (!roles.includes(req.user.role)) {
      return next(
        new ApiError(403, 'Accès refusé : rôle insuffisant', 'FORBIDDEN_ROLE')
      );
    }
    next();
  };
};

// Bloque si compte bloqué
const checkActive = (req, res, next) => {
  if (req.user && req.user.status === USER_STATUS.BLOCKED) {
    return next(new ApiError(403, 'Compte bloqué', 'ACCOUNT_BLOCKED'));
  }
  next();
};

module.exports = { protect, authorize, checkActive };
