// =====================================================
// FoodiGo — scripts/seedOwner.js
// Crée un restaurant_owner de test
// =====================================================

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const { ROLES, USER_STATUS } = require('../utils/constants');

const OWNER_EMAIL = 'owner@foodigo.com';
const OWNER_PASSWORD = 'Owner@1234';

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ Connecté à MongoDB : ${mongoose.connection.name}`);

    const existing = await User.findOne({ email: OWNER_EMAIL });
    if (existing) {
      console.log(`ℹ️  Restaurant Owner existe déjà : ${OWNER_EMAIL}`);
      await mongoose.connection.close();
      process.exit(0);
    }

    const owner = await User.create({
      firstName: 'Sofia',
      lastName: 'Owner',
      email: OWNER_EMAIL,
      password: OWNER_PASSWORD,
      role: ROLES.RESTAURANT_OWNER,
      status: USER_STATUS.ACTIVE,
    });

    console.log('');
    console.log('==================================================');
    console.log('✅ Restaurant Owner créé avec succès');
    console.log(`📧 Email    : ${owner.email}`);
    console.log(`🔑 Password : ${OWNER_PASSWORD}`);
    console.log(`🎭 Rôle     : ${owner.role}`);
    console.log('==================================================');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`❌ Échec : ${error.message}`);
    process.exit(1);
  }
};

run();
