const nodemailer = require('nodemailer');

const isPlaceholder = (value) =>
  ['ton-adresse@gmail.com', 'mot-de-passe-d’application'].includes(
    value.trim().toLowerCase()
  );

const isConfiguredValue = (value) =>
  typeof value === 'string' && value.trim().length > 0 && !isPlaceholder(value);

const isConfigured = () =>
  Boolean(
    isConfiguredValue(process.env.SMTP_HOST) &&
      isConfiguredValue(process.env.SMTP_USER) &&
      isConfiguredValue(process.env.SMTP_PASS) &&
      isConfiguredValue(process.env.SMTP_PORT)
  );

const createTransport = () => {
  if (!isConfigured()) {
    throw new Error('SMTP settings are incomplete');
  }

  const port = Number(process.env.SMTP_PORT);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const sendPasswordResetCode = async (user, code) => {
  const transporter = createTransport();

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: user.email,
    subject: 'Code de récupération FoodiGo',
    text: [
      `Bonjour ${user.firstName},`,
      '',
      `Ton code de récupération FoodiGo est : ${code}`,
      'Il expire dans 10 minutes et ne peut être utilisé qu’une seule fois.',
      'Si tu n’as pas demandé ce code, ignore cet e-mail.',
    ].join('\n'),
  });
};

const sendActivationLink = async (user, token, publicApiUrl) => {
  const transporter = createTransport();
  const activationUrl = `${publicApiUrl.replace(/\/+$/, '')}/api/v1/auth/activate/${token}`;

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: user.email,
    subject: 'Active ton compte FoodiGo',
    text: [
      `Bonjour ${user.firstName},`,
      '',
      'Clique sur ce lien pour activer ton compte FoodiGo :',
      activationUrl,
      '',
      'Ce lien expire dans 24 heures et ne peut être utilisé qu’une seule fois.',
      'Si tu n’as pas créé ce compte, ignore cet e-mail.',
    ].join('\n'),
  });
};

module.exports = { isConfigured, sendPasswordResetCode, sendActivationLink };
