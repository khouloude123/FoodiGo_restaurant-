// =====================================================
// FoodiGo — scripts/seedNotifications.js
// Cree quelques notifications de test pour chaque role
// =====================================================

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { NOTIFICATION_TYPE } = require('../utils/constants');

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ Connecte a MongoDB : ${mongoose.connection.name}`);

    const recipients = await User.find({ email: { $in: ['admin@foodigo.com', 'owner@foodigo.com', 'client@foodigo.com', 'driver@foodigo.com'] } });

    let created = 0;
    for (const user of recipients) {
      const exists = await Notification.findOne({ recipient: user._id });
      if (exists) {
        console.log(`ℹ️  Notifs deja presentes pour ${user.email}`);
        continue;
      }

      await Notification.create({
        recipient: user._id,
        type: NOTIFICATION_TYPE.NEW_ORDER,
        title: 'Bienvenue sur FoodiGo',
        message: `Bonjour ${user.firstName}, votre compte est pret.`,
        data: {},
      });
      created++;
    }

    console.log(`✅ ${created} notification(s) creee(s)`);

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`❌ Echec : ${error.message}`);
    process.exit(1);
  }
};

run();
