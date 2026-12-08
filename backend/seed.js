require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Customer = require('./models/Customer');
const Hub = require('./models/Hub');
const Parcel = require('./models/Parcel');

const hubs = [
  { name: 'Ahmedabad Central', city: 'Ahmedabad', pincode: '380001', isOperational: true },
  { name: 'Surat Gateway', city: 'Surat', pincode: '395003', isOperational: true },
  { name: 'Vadodara North', city: 'Vadodara', pincode: '390001', isOperational: false }
];

async function seed() {
  await connectDB();
  const collections = await mongoose.connection.db.listCollections({}, { nameOnly: true }).toArray();
  const existingNames = new Set(collections.map((collection) => collection.name));
  for (const model of [Customer, Hub, Parcel]) {
    if (!existingNames.has(model.collection.collectionName)) {
      await model.createCollection();
      console.log(`Created collection ${model.collection.collectionName}`);
    }
  }
  await Promise.all([Customer.createIndexes(), Hub.createIndexes(), Parcel.createIndexes()]);
  for (const hub of hubs) {
    await Hub.updateOne({ name: hub.name, city: hub.city }, { $set: hub }, { upsert: true, runValidators: true });
  }
  console.log('Three SwiftParcel hubs are seeded (two operational, one closed).');
  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error('Hub seeding failed:', error.message);
  mongoose.disconnect().finally(() => {
    process.exitCode = 1;
  });
});
