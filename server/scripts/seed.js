import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { MONGODB_URI } from '../config/env.js';
import Device from '../models/Device.js';
import Checkout from '../models/Checkout.js';
import Counter, { nextAssetId } from '../models/Counter.js';
import { DAY_MS, endOfISTDay, toISTDay } from '../utils/dates.js';

import { DEVICES, CHECKOUTS } from './sampleData.js';

const daysFromNow = (days) => new Date(Date.now() + days * DAY_MS);

async function insertSampleData() {
  const deviceIds = [];
  for (const [index, [name, brand, category, serialNumber]] of DEVICES.entries()) {
    const device = await Device.create({
      assetId: await nextAssetId(), name, brand, category, serialNumber,
      createdAt: daysFromNow(-60 + index), // added before anyone borrowed them
    });
    deviceIds.push(device._id);
  }

  for (const row of CHECKOUTS) {
    const [index, employeeName, employeeEmail, purpose, out, due, returned, returnCondition, remarks] = row;
    const isReturned = returned !== undefined;
    await Checkout.create({
      deviceId: deviceIds[index],
      employeeName,
      employeeEmail,
      purpose,
      checkoutDate: daysFromNow(out),
      dueDate: endOfISTDay(toISTDay(daysFromNow(due))),
      ...(isReturned && {
        status: 'returned', returnDate: daysFromNow(returned), returnCondition, remarks,
      }),
    });
    if (returnCondition === 'Damaged') {
      await Device.updateOne({ _id: deviceIds[index] }, { underMaintenance: true });
    }
  }
}

async function seed() {
  await connectDB(MONGODB_URI);

  if (process.argv.includes('--reset')) {
    await Promise.all([Device.deleteMany(), Checkout.deleteMany(), Counter.deleteMany()]);
    console.log('Existing DeviceDesk records deleted (--reset).');
  } else if ((await Device.exists({})) || (await Checkout.exists({}))) {
    console.log('The database already has records, so nothing was changed.');
    console.log('To delete them and start again: npm run seed -- --reset');
    return;
  }

  await insertSampleData();
  console.log(`Added ${DEVICES.length} devices and ${CHECKOUTS.length} checkouts.`);
}

try {
  await seed();
} catch (error) {
  console.error(`Seeding failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
