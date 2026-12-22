// =====================================================
// FoodiGo — scripts/seedAdmin.js
// Crée le premier Super Admin (idempotent)
// =====================================================

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const { ROLES, USER_STATUS } = require('../utils/constants');

const ADMIN_EMAIL = 'admin@foodigo.com';
const ADMIN_PASSWORD = 'Admin@1234';

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ Connecté à MongoDB : ${mongoose.connection.name}`);

    const existing = await User.findOne({ email: ADMIN_EMAIL });
    if (existing) {
      console.log(`ℹ️  Super Admin existe déjà : ${ADMIN_EMAIL}`);
      await mongoose.connection.close();
      process.exit(0);
    }

    const admin = await User.create({
      firstName: 'Super',
      lastName: 'Admin',
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: ROLES.SUPER_ADMIN,
      status: USER_STATUS.ACTIVE,
    });

    console.log('');
    console.log('==================================================');
    console.log('✅ Super Admin créé avec succès');
    console.log(`📧 Email    : ${admin.email}`);
    console.log(`🔑 Password : ${ADMIN_PASSWORD}`);
    console.log(`🎭 Rôle     : ${admin.role}`);
    console.log('==================================================');
    console.log('');
    console.log('👉 Ouvre MongoDB Compass → Refresh');
    console.log('👉 Base `foodigo` → collection `users` → 1 document');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`❌ Échec : ${error.message}`);
    process.exit(1);
  }
};

run();
