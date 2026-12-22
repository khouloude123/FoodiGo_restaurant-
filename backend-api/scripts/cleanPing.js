require('dotenv').config();
const mongoose = require('mongoose');

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await mongoose.connection.collection('ping').drop().catch(() => {});
    console.log('Collection `ping` supprimee.');
    await mongoose.connection.close();
    process.exit(0);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
};

run();
