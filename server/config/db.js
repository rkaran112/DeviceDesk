import mongoose from 'mongoose';
import Device from '../models/Device.js';
import Checkout from '../models/Checkout.js';

export async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is missing. Copy .env.example to .env first.');
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });

  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  if (!hello.setName && hello.msg !== 'isdbgrid') {
    await mongoose.disconnect();
    throw new Error('DeviceDesk requires a MongoDB replica set. Stop standalone MongoDB and run npm run db.');
  }

  // init() builds the unique indexes. We wait for it so that no request is
  // accepted before the database can reject duplicate checkouts.
  await Promise.all([Device.init(), Checkout.init()]);
}
