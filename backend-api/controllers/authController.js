// =====================================================
// FoodiGo — controllers/authController.js
// =====================================================

const User = require('../models/User');
const {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} = require('crypto');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const generateToken = require('../utils/generateToken');
const emailService = require('../services/emailService');
const { ROLES, USER_STATUS } = require('../utils/constants');

const PASSWORD_RESET_TTL_MS = 10 * 60 * 1000;
const PASSWORD_RESET_COOLDOWN_MS = 60 * 1000;
const PASSWORD_RESET_MAX_ATTEMPTS = 5;
const EMAIL_ACTIVATION_TTL_MS = 24 * 60 * 60 * 1000;
const EMAIL_ACTIVATION_COOLDOWN_MS = 60 * 1000;

const isDevelopment = () =>
  !process.env.NODE_ENV || process.env.NODE_ENV === 'development';

const hashActivationToken = (token) =>
  createHash('sha256').update(token).digest('hex');

const hashResetCode = (code) =>
  createHmac('sha256', process.env.JWT_SECRET || 'foodigo-development-reset-key')
    .update(code)
    .digest('hex');

const clearPasswordReset = (user) => {
  user.passwordResetCodeHash = null;
  user.passwordResetExpires = null;
  user.passwordResetAttempts = 0;
  user.passwordResetRequestedAt = null;
};

const clearEmailActivation = (user) => {
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpires = null;
  user.emailVerificationRequestedAt = null;
};

const getPublicApiUrl = (req) => {
  if (process.env.API_PUBLIC_URL) {
    return process.env.API_PUBLIC_URL.replace(/\/+$/, '');
  }
  if (process.env.NODE_ENV === 'production') {
    throw new ApiError(
      503,
      'API_PUBLIC_URL doit être configuré pour activer les comptes par e-mail',
      'API_PUBLIC_URL_NOT_CONFIGURED'
    );
  }
  return `${req.protocol}://${req.get('host')}`;
};

const sendActivationLink = async (user, req) => {
  const now = new Date();
  const emailConfigured = emailService.isConfigured();
  const lastRequest = user.emailVerificationRequestedAt?.getTime();
  if (
    emailConfigured &&
    lastRequest &&
    now.getTime() - lastRequest < EMAIL_ACTIVATION_COOLDOWN_MS
  ) {
    return null;
  }

  if (!emailConfigured && !isDevelopment()) {
    throw new ApiError(
      503,
      'Le service d’activation par e-mail n’est pas configuré',
      'EMAIL_SERVICE_NOT_CONFIGURED'
    );
  }

  const publicApiUrl = getPublicApiUrl(req);
  const token = randomBytes(32).toString('hex');
  user.emailVerificationTokenHash = hashActivationToken(token);
  user.emailVerificationExpires = new Date(now.getTime() + EMAIL_ACTIVATION_TTL_MS);
  user.emailVerificationRequestedAt = now;
  await user.save();

  if (!emailConfigured) {
    return { developmentActivationToken: token };
  }

  try {
    await emailService.sendActivationLink(user, token, publicApiUrl);
  } catch (error) {
    clearEmailActivation(user);
    await user.save();
    console.error('Account activation email failed:', error.message);
    throw new ApiError(
      503,
      'Impossible d’envoyer le lien d’activation. Vérifie la configuration e-mail.',
      'EMAIL_DELIVERY_FAILED'
    );
  }
  return null;
};

// POST /api/v1/auth/register
const register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, phone } = req.body;
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'Cet email est déjà utilisé', 'EMAIL_TAKEN');
  }

  // Sécurité : on n'autorise pas la création directe de super_admin / owner / driver
  // via cette route publique. Seul "client" est autorisé.
  const safeRole = ROLES.CLIENT;

  const user = await User.create({
    firstName,
    lastName,
    email,
    password,
    phone,
    role: safeRole,
    status: USER_STATUS.ACTIVE,
    emailVerified: true,
  });

  res.status(201).json({
    success: true,
    message: 'Compte créé. Tu peux te connecter.',
    data: { email: user.email },
  });
});

// POST /api/v1/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Email ou mot de passe incorrect', 'BAD_CREDENTIALS');
  }

  if (user.status === USER_STATUS.BLOCKED) {
    throw new ApiError(403, 'Compte bloqué', 'ACCOUNT_BLOCKED');
  }

  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Email ou mot de passe incorrect', 'BAD_CREDENTIALS');
  }

  const token = generateToken(user);

  // Réponse sans mot de passe
  const safeUser = user.toObject();
  delete safeUser.password;

  res.status(200).json({
    success: true,
    message: 'Connexion réussie',
    data: { user: safeUser, token },
  });
});

// POST /api/v1/auth/resend-activation
const resendActivation = asyncHandler(async (req, res) => {
  if (!emailService.isConfigured() && !isDevelopment()) {
    throw new ApiError(
      503,
      'Le service d’activation par e-mail n’est pas configuré',
      'EMAIL_SERVICE_NOT_CONFIGURED'
    );
  }

  const email = req.body.email.trim().toLowerCase();
  const user = await User.findOne({ email }).select(
    '+emailVerificationRequestedAt'
  );
  let activation;
  if (user && user.emailVerified === false) {
    activation = await sendActivationLink(user, req);
  }

  res.status(200).json({
    success: true,
    message: 'Si le compte attend une activation, un lien sera envoyé.',
    ...(activation?.developmentActivationToken && {
      data: { developmentActivationToken: activation.developmentActivationToken },
    }),
  });
});

// GET /api/v1/auth/activate/:token
const activateAccount = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    emailVerificationTokenHash: hashActivationToken(req.params.token),
    emailVerificationExpires: { $gt: new Date() },
    emailVerified: false,
  }).select('+emailVerificationTokenHash +emailVerificationExpires');

  if (!user) {
    return res
      .status(400)
      .type('html')
      .send('<h1>Lien d’activation invalide ou expiré</h1><p>Demande un nouveau lien depuis FoodiGo.</p>');
  }

  user.emailVerified = true;
  clearEmailActivation(user);
  await user.save();

  res
    .status(200)
    .type('html')
    .send('<h1>Compte FoodiGo activé</h1><p>Tu peux maintenant te connecter dans l’application.</p>');
});

// POST /api/v1/auth/forgot-password
const requestPasswordReset = asyncHandler(async (req, res) => {
  const emailConfigured = emailService.isConfigured();
  if (!emailConfigured && !isDevelopment()) {
    throw new ApiError(
      503,
      'Le service de récupération par e-mail n’est pas configuré',
      'EMAIL_SERVICE_NOT_CONFIGURED'
    );
  }

  const email = req.body.email.trim().toLowerCase();
  const user = await User.findOne({ email }).select('+passwordResetRequestedAt');
  const message = 'Si un compte est associé à cette adresse, un code sera envoyé.';
  let developmentResetCode;

  if (user) {
    const now = new Date();
    const lastRequest = user.passwordResetRequestedAt?.getTime();
    if (
      emailConfigured &&
      lastRequest &&
      now.getTime() - lastRequest < PASSWORD_RESET_COOLDOWN_MS
    ) {
      return res.status(200).json({ success: true, message });
    }

    const code = String(randomInt(100000, 1000000));
    user.passwordResetCodeHash = hashResetCode(code);
    user.passwordResetExpires = new Date(now.getTime() + PASSWORD_RESET_TTL_MS);
    user.passwordResetAttempts = 0;
    user.passwordResetRequestedAt = now;
    await user.save();

    if (emailConfigured) {
      try {
        await emailService.sendPasswordResetCode(user, code);
      } catch (error) {
        clearPasswordReset(user);
        await user.save();
        console.error('Password reset email failed:', error.message);
        throw new ApiError(
          503,
          'Impossible d’envoyer le code de récupération. Réessaie plus tard.',
          'EMAIL_DELIVERY_FAILED'
        );
      }
    } else {
      developmentResetCode = code;
    }
  }

  res.status(200).json({
    success: true,
    message,
    ...(developmentResetCode && {
      data: { developmentResetCode },
    }),
  });
});

// POST /api/v1/auth/reset-password
const resetPassword = asyncHandler(async (req, res) => {
  const email = req.body.email.trim().toLowerCase();
  const user = await User.findOne({ email }).select(
    '+password +passwordResetCodeHash +passwordResetExpires +passwordResetAttempts'
  );
  const invalidCode = () => new ApiError(
    400,
    'Code invalide ou expiré',
    'INVALID_RESET_CODE'
  );

  if (
    !user ||
    !user.passwordResetCodeHash ||
    !user.passwordResetExpires
  ) {
    throw invalidCode();
  }

  if (user.passwordResetExpires.getTime() <= Date.now()) {
    clearPasswordReset(user);
    await user.save();
    throw invalidCode();
  }

  if (user.passwordResetAttempts >= PASSWORD_RESET_MAX_ATTEMPTS) {
    clearPasswordReset(user);
    await user.save();
    throw invalidCode();
  }

  const expectedHash = Buffer.from(user.passwordResetCodeHash, 'hex');
  const providedHash = Buffer.from(hashResetCode(req.body.code), 'hex');
  if (
    expectedHash.length !== providedHash.length ||
    !timingSafeEqual(expectedHash, providedHash)
  ) {
    user.passwordResetAttempts += 1;
    if (user.passwordResetAttempts >= PASSWORD_RESET_MAX_ATTEMPTS) {
      clearPasswordReset(user);
    }
    await user.save();
    throw invalidCode();
  }

  user.password = req.body.newPassword;
  clearPasswordReset(user);
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Mot de passe réinitialisé. Connecte-toi avec ton nouveau mot de passe.',
  });
});

// GET /api/v1/auth/me
const me = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});

// PUT /api/v1/auth/me
const updateMe = asyncHandler(async (req, res) => {
  const allowed = ['firstName', 'lastName', 'phone', 'avatar', 'addresses'];
  const updates = {};
  allowed.forEach((k) => {
    if (req.body[k] !== undefined) updates[k] = req.body[k];
  });

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    success: true,
    message: 'Profil mis à jour',
    data: { user },
  });
});

// PUT /api/v1/auth/password
const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new ApiError(404, 'Utilisateur introuvable', 'USER_NOT_FOUND');
  }

  const isMatch = await user.matchPassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(401, 'Mot de passe actuel incorrect', 'BAD_CREDENTIALS');
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Mot de passe mis à jour',
  });
});

module.exports = {
  register,
  login,
  resendActivation,
  activateAccount,
  requestPasswordReset,
  resetPassword,
  me,
  updateMe,
  updatePassword,
};
