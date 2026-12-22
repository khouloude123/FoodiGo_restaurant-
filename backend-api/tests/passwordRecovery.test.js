const test = require('node:test');
const assert = require('node:assert/strict');
const User = require('../models/User');
const emailService = require('../services/emailService');
const {
  requestPasswordReset,
  resetPassword,
} = require('../controllers/authController');

const invoke = (handler, req) =>
  new Promise((resolve, reject) => {
    const res = {
      statusCode: null,
      body: null,
      status(statusCode) {
        this.statusCode = statusCode;
        return this;
      },
      json(body) {
        this.body = body;
        resolve(this);
        return this;
      },
    };
    handler(req, res, reject);
  });

test('password recovery sends a one-time code and accepts it only once', async () => {
  const originalFindOne = User.findOne;
  const originalIsConfigured = emailService.isConfigured;
  const originalSendPasswordResetCode = emailService.sendPasswordResetCode;
  let deliveredCode;
  const user = {
    email: 'amira@example.com',
    firstName: 'Amira',
    password: 'old-password-hash',
    passwordResetAttempts: 0,
    async save() {},
  };
  User.findOne = () => ({ select: async () => user });
  emailService.isConfigured = () => true;
  emailService.sendPasswordResetCode = async (_user, code) => {
    deliveredCode = code;
  };

  try {
    const requestResponse = await invoke(requestPasswordReset, {
      body: { email: user.email },
    });

    assert.equal(requestResponse.statusCode, 200);
    assert.match(deliveredCode, /^\d{6}$/);
    assert.notEqual(user.passwordResetCodeHash, deliveredCode);
    assert.ok(user.passwordResetExpires instanceof Date);

    await assert.rejects(
      invoke(resetPassword, {
        body: {
          email: user.email,
          code: '000000',
          newPassword: 'new-password',
        },
      }),
      (error) => error.code === 'INVALID_RESET_CODE',
    );
    assert.equal(user.passwordResetAttempts, 1);

    const resetResponse = await invoke(resetPassword, {
      body: {
        email: user.email,
        code: deliveredCode,
        newPassword: 'new-password',
      },
    });

    assert.equal(resetResponse.statusCode, 200);
    assert.equal(user.password, 'new-password');
    assert.equal(user.passwordResetCodeHash, null);
    assert.equal(user.passwordResetExpires, null);
    await assert.rejects(
      invoke(resetPassword, {
        body: {
          email: user.email,
          code: deliveredCode,
          newPassword: 'another-password',
        },
      }),
      (error) => error.code === 'INVALID_RESET_CODE',
    );
  } finally {
    User.findOne = originalFindOne;
    emailService.isConfigured = originalIsConfigured;
    emailService.sendPasswordResetCode = originalSendPasswordResetCode;
  }
});

test('password recovery reports missing SMTP configuration', async () => {
  const originalIsConfigured = emailService.isConfigured;
  const originalNodeEnv = process.env.NODE_ENV;
  emailService.isConfigured = () => false;
  process.env.NODE_ENV = 'production';

  try {
    await assert.rejects(
      invoke(requestPasswordReset, {
        body: { email: 'amira@example.com' },
      }),
      (error) =>
        error.statusCode === 503 &&
        error.code === 'EMAIL_SERVICE_NOT_CONFIGURED',
    );
  } finally {
    emailService.isConfigured = originalIsConfigured;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }
});

test('development password recovery returns a local code without SMTP', async () => {
  const originalFindOne = User.findOne;
  const originalIsConfigured = emailService.isConfigured;
  const originalNodeEnv = process.env.NODE_ENV;
  const user = {
    email: 'local-client@example.test',
    firstName: 'Local',
    password: 'old-password-hash',
    passwordResetAttempts: 0,
    async save() {},
  };
  User.findOne = () => ({ select: async () => user });
  emailService.isConfigured = () => false;
  process.env.NODE_ENV = 'development';

  try {
    const requestResponse = await invoke(requestPasswordReset, {
      body: { email: user.email },
    });
    const code = requestResponse.body.data.developmentResetCode;

    assert.equal(requestResponse.statusCode, 200);
    assert.match(code, /^\d{6}$/);
    assert.notEqual(user.passwordResetCodeHash, code);

    const resetResponse = await invoke(resetPassword, {
      body: {
        email: user.email,
        code,
        newPassword: 'new-password',
      },
    });

    assert.equal(resetResponse.statusCode, 200);
    assert.equal(user.password, 'new-password');
    assert.equal(user.passwordResetCodeHash, null);
  } finally {
    User.findOne = originalFindOne;
    emailService.isConfigured = originalIsConfigured;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }
});

test('development password recovery does not return a code for unknown email', async () => {
  const originalFindOne = User.findOne;
  const originalIsConfigured = emailService.isConfigured;
  const originalNodeEnv = process.env.NODE_ENV;
  User.findOne = () => ({ select: async () => null });
  emailService.isConfigured = () => false;
  process.env.NODE_ENV = 'development';

  try {
    const response = await invoke(requestPasswordReset, {
      body: { email: 'unknown@example.test' },
    });

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.data, undefined);
  } finally {
    User.findOne = originalFindOne;
    emailService.isConfigured = originalIsConfigured;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }
});
