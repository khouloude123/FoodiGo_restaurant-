// =====================================================
// FoodiGo — scripts/seedDriver.js
// Cree un livreur de test (User + Driver)
// =====================================================

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Driver = require('../models/Driver');
const { ROLES, USER_STATUS, VEHICLE_TYPE } = require('../utils/constants');

const EMAIL = 'driver@foodigo.com';
const PASSWORD = 'Driver@1234';

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ Connecte a MongoDB : ${mongoose.connection.name}`);

    let user = await User.findOne({ email: EMAIL });
    if (!user) {
      user = await User.create({
        firstName: 'Karim',
        lastName: 'Driver',
        email: EMAIL,
        password: PASSWORD,
        phone: '0611111111',
        role: ROLES.DELIVERY_DRIVER,
        status: USER_STATUS.ACTIVE,
      });
      console.log('✅ User cree');
    } else {
      console.log('ℹ️  User existe deja');
    }

    let driver = await Driver.findOne({ user: user._id });
    if (!driver) {
      driver = await Driver.create({
        user: user._id,
        cin: '12345678',
        address: 'Tunis',
        vehicleType: VEHICLE_TYPE.MOTO,
        vehicleInfo: { plate: 'TN-1234', model: 'Yamaha' },
        status: USER_STATUS.ACTIVE,
        isAvailable: true,
      });
      console.log('✅ Profil Driver cree');
    } else {
      console.log('ℹ️  Profil Driver existe deja');
    }

    console.log('');
    console.log('==================================================');
    console.log('✅ Livreur de test pret');
    console.log(`📧 Email    : ${EMAIL}`);
    console.log(`🔑 Password : ${PASSWORD}`);
    console.log(`🎭 Role     : ${ROLES.DELIVERY_DRIVER}`);
    console.log(`🆔 DriverId : ${driver._id}`);
    console.log('==================================================');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`❌ Echec : ${error.message}`);
    process.exit(1);
  }
};

run();
