require('dotenv').config();
const mongoose = require('mongoose');

const run = async () => {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) throw new Error('MONGO_URI manquant dans .env');

    await mongoose.connect(uri);
    console.log(`Connecté à MongoDB : ${mongoose.connection.name}`);

    const collection = mongoose.connection.collection('ping');
    await collection.insertOne({
      message: 'FoodiGo database initialized',
      createdAt: new Date(),
    });

    console.log('Document `ping` inséré -> la base `foodigo` existe maintenant.');
    console.log('Ouvre MongoDB Compass et clique sur Refresh.');

    await mongoose.connection.close();
    console.log('Connexion MongoDB fermee proprement.');
    process.exit(0);
  } catch (error) {
    console.error(`Echec : ${error.message}`);
    process.exit(1);
  }
};

run();
