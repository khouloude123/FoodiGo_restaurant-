// =====================================================
// FoodiGo — server.js
// Bootstrap du serveur Express + connexion MongoDB
// =====================================================

require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/database');
const { processDispatchableOrders } = require('./services/driverDispatchService');

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

if (NODE_ENV === 'production' &&
    (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET === 'change_me_with_a_long_random_secret')) {
  throw new Error('JWT_SECRET doit contenir au moins 32 caracteres aleatoires en production');
}

const startServer = async () => {
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log('');
    console.log('==================================================');
    console.log(`🍔  FoodiGo API démarrée`);
    console.log(`🌍  Environnement : ${NODE_ENV}`);
    console.log(`🚀  URL           : http://localhost:${PORT}`);
    console.log(`❤️   Health check  : http://localhost:${PORT}/api/v1/health`);
    console.log('==================================================');
    console.log('');
  });
  const dispatchTimer = setInterval(() => {
    processDispatchableOrders().catch((err) =>
      console.error('❌ Driver dispatch failed:', err),
    );
  }, 5_000);
  dispatchTimer.unref();
  processDispatchableOrders().catch((err) =>
    console.error('❌ Driver dispatch failed:', err),
  );
  server.on('close', () => clearInterval(dispatchTimer));

  process.on('unhandledRejection', (err) => {
    console.error('❌ Unhandled Rejection:', err);
    server.close(() => process.exit(1));
  });

  process.on('uncaughtException', (err) => {
    console.error('❌ Uncaught Exception:', err);
    process.exit(1);
  });
};

startServer();