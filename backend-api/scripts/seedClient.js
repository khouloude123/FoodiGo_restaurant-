// =====================================================
// FoodiGo — scripts/seedClient.js
// Cree un client de test
// =====================================================

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const { ROLES, USER_STATUS } = require('../utils/constants');

const CLIENT_EMAIL = 'client@foodigo.com';
const CLIENT_PASSWORD = 'Client@1234';

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ Connecte a MongoDB : ${mongoose.connection.name}`);

    const existing = await User.findOne({ email: CLIENT_EMAIL });
    if (existing) {
      console.log(`ℹ️  Client existe deja : ${CLIENT_EMAIL}`);
      await mongoose.connection.close();
      process.exit(0);
    }

    const client = await User.create({
      firstName: 'Youssef',
      lastName: 'Client',
      email: CLIENT_EMAIL,
      password: CLIENT_PASSWORD,
      phone: '0600000000',
      role: ROLES.CLIENT,
      status: USER_STATUS.ACTIVE,
      addresses: [
        {
          label: 'Domicile',
          street: '5 Avenue Habib Bourguiba',
          city: 'Tunis',
          zip: '1000',
          phone: '0600000000',
        },
      ],
    });

    console.log('');
    console.log('==================================================');
    console.log('✅ Client cree avec succes');
    console.log(`📧 Email    : ${client.email}`);
    console.log(`🔑 Password : ${CLIENT_PASSWORD}`);
    console.log(`🎭 Role     : ${client.role}`);
    console.log('==================================================');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`❌ Echec : ${error.message}`);
    process.exit(1);
  }
};

run();
