const test = require('node:test');
const assert = require('node:assert/strict');
const User = require('../models/User');
const emailService = require('../services/emailService');
const { login, register } = require('../controllers/authController');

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

test('client registration completes without email activation or SMTP', async () => {
  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  const originalIsConfigured = emailService.isConfigured;
  const originalSendActivationLink = emailService.sendActivationLink;
  const originalNodeEnv = process.env.NODE_ENV;
  let createdUser;
  let activationEmailSent = false;

  User.findOne = async () => null;
  User.create = async (data) => {
    createdUser = data;
    return { email: data.email };
  };
  emailService.isConfigured = () => false;
  emailService.sendActivationLink = async () => {
    activationEmailSent = true;
  };
  process.env.NODE_ENV = 'production';

  try {
    const response = await invoke(register, {
      body: {
        firstName: 'Local',
        lastName: 'Client',
        email: 'local-client@example.test',
        password: 'StrongPass123',
      },
    });

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.data.email, 'local-client@example.test');
    assert.equal(createdUser.emailVerified, true);
    assert.equal(activationEmailSent, false);
  } finally {
    User.findOne = originalFindOne;
    User.create = originalCreate;
    emailService.isConfigured = originalIsConfigured;
    emailService.sendActivationLink = originalSendActivationLink;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }
});

test('login permits a legacy client account without verified email', async () => {
  const originalFindOne = User.findOne;
  const originalJwtSecret = process.env.JWT_SECRET;
  const user = {
    _id: 'legacy-client-id',
    email: 'legacy-client@example.test',
    role: 'client',
    status: 'active',
    emailVerified: false,
    async matchPassword() {
      return true;
    },
    toObject() {
      return {
        _id: this._id,
        email: this.email,
        role: this.role,
        status: this.status,
        emailVerified: this.emailVerified,
      };
    },
  };

  process.env.JWT_SECRET = 'test-secret';
  User.findOne = () => ({ select: async () => user });

  try {
    const response = await invoke(login, {
      body: {
        email: user.email,
        password: 'StrongPass123',
      },
    });

    assert.equal(response.statusCode, 200);
    assert.ok(response.body.data.token);
    assert.equal(response.body.data.user.emailVerified, false);
  } finally {
    User.findOne = originalFindOne;
    if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalJwtSecret;
  }
});

test('example SMTP credentials are treated as unconfigured', () => {
  const originalSmtpHost = process.env.SMTP_HOST;
  const originalSmtpPort = process.env.SMTP_PORT;
  const originalSmtpUser = process.env.SMTP_USER;
  const originalSmtpPass = process.env.SMTP_PASS;

  process.env.SMTP_HOST = 'smtp.gmail.com';
  process.env.SMTP_PORT = '587';
  process.env.SMTP_USER = 'ton-adresse@gmail.com';
  process.env.SMTP_PASS = 'mot-de-passe-d’application';

  try {
    assert.equal(emailService.isConfigured(), false);
  } finally {
    if (originalSmtpHost === undefined) delete process.env.SMTP_HOST;
    else process.env.SMTP_HOST = originalSmtpHost;
    if (originalSmtpPort === undefined) delete process.env.SMTP_PORT;
    else process.env.SMTP_PORT = originalSmtpPort;
    if (originalSmtpUser === undefined) delete process.env.SMTP_USER;
    else process.env.SMTP_USER = originalSmtpUser;
    if (originalSmtpPass === undefined) delete process.env.SMTP_PASS;
    else process.env.SMTP_PASS = originalSmtpPass;
  }
});
