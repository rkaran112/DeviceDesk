import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { MONGODB_URI } from '../config/env.js';
import Device from '../models/Device.js';
import Checkout from '../models/Checkout.js';
import Counter, { nextAssetId } from '../models/Counter.js';
import { DAY_MS, endOfISTDay, toISTDay } from '../utils/dates.js';

const DEVICES = [
  ['Samsung Galaxy S23', 'Samsung', 'Phone', 'R5CW20A1B3K'],
  ['iPhone 15', 'Apple', 'Phone', 'F2LXK9P0Q1'],
  ['Google Pixel 8', 'Google', 'Phone', '38211FDJH00A4T'],
  ['OnePlus 12', 'OnePlus', 'Phone', 'OP12C7E4410'],
  ['MacBook Air M2', 'Apple', 'Laptop', 'C02HM2Q1Q6L4'],
  ['Dell Latitude 5440', 'Dell', 'Laptop', '7XK4LQ3'],
  ['Lenovo ThinkPad E14', 'Lenovo', 'Laptop', 'PF4B2M9X'],
  ['iPad Air', 'Apple', 'Tablet', 'DMPGQ1L7Q1GC'],
  ['Samsung Galaxy Tab S9', 'Samsung', 'Tablet', 'R52W70B9XZE'],
  ['iPhone 13', 'Apple', 'Phone', 'G6TZN0B4N7'],
  ['Redmi Note 13', 'Xiaomi', 'Phone', 'XM13N55P0921'],
  ['Meta Quest 3', 'Meta', 'Other', '2G0YC5ZF8R'],
];

// Dates are days from today, so the demo always looks current.
// Fields: device, employee, email, purpose, out, due, returned, condition, remarks
const CHECKOUTS = [
  [1, 'Ananya Rao', 'ananya.rao@example.com', 'iOS 17 regression testing', -4, 2],
  [4, 'Rahul Menon', 'rahul.menon@example.com', 'Building the release candidate', -6, 5],
  [7, 'Sara Thomas', 'sara.thomas@example.com', 'Tablet layout review', -2, 1],
  [2, 'Vikram Shah', 'vikram.shah@example.com', 'Push notification debugging', -12, -3],
  [5, 'Neha Kulkarni', 'neha.kulkarni@example.com', 'Windows installer testing', -20, -6],
  [0, 'Arjun Nair', 'arjun.nair@example.com', 'Camera permission testing', -15, -9, -10, 'Good'],
  [3, 'Priya Iyer', 'priya.iyer@example.com', 'Dark mode checks', -9, -4, -5, 'Good', 'Charger included'],
  [8, 'David Mathew', 'david.mathew@example.com', 'Client demo', -8, -5, -3, 'Good', 'Returned after the demo was extended'],
  [9, 'Fatima Khan', 'fatima.khan@example.com', 'Older device performance testing', -7, -1, -1, 'Damaged', 'Cracked screen, needs replacement'],
  [1, 'Karthik Reddy', 'karthik.reddy@example.com', 'App Store screenshots', -25, -18, -19, 'Good'],
];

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
