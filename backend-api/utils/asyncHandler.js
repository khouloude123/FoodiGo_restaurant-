// =====================================================
// FoodiGo — utils/asyncHandler.js
// Wrap async controllers -> captures les erreurs
// =====================================================

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
