// =====================================================
// FoodiGo — config/database.js
// Connexion MongoDB via Mongoose
// =====================================================

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI;

    if (!uri) {
      throw new Error('MONGO_URI manquant dans .env');
    }

    const conn = await mongoose.connect(uri);

    console.log(`✅ MongoDB connected : ${conn.connection.name}`);
    console.log(`🌐 Host             : ${conn.connection.host}`);
    console.log(`🔌 Port             : ${conn.connection.port || 'default'}`);

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  MongoDB disconnected');
    });

    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB error:', err.message);
    });
  } catch (error) {
    console.error(`❌ MongoDB connection failed : ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;