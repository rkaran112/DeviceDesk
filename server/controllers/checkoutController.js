import { checkFilter, checkTextFields } from '../utils/validation.js';
import mongoose from 'mongoose';
import Device from '../models/Device.js';
import Checkout from '../models/Checkout.js';
import ApiError from '../utils/ApiError.js';
import { containsText } from '../utils/search.js';
import { formatCheckout, overdueFilter } from '../utils/status.js';
import { endOfISTDay, isValidDay, toISTDay } from '../utils/dates.js';

const DEVICE_FIELDS = 'name assetId brand category';

export async function getCheckouts(req, res) {
  const { search, status } = req.query;

  checkFilter(status, ['active', 'returned', 'overdue'], 'checkout status');

  // "active" means not returned yet, so it includes overdue checkouts.
  const filter = {};
  if (status === 'active' || status === 'returned') filter.status = status;
  if (status === 'overdue') Object.assign(filter, overdueFilter());

  if (search) {
    const text = containsText(search);
    const deviceIds = await Device.find({ $or: [{ name: text }, { assetId: text }] }).distinct('_id');
    filter.$or = [
      { employeeName: text },
      { employeeEmail: text },
      { deviceId: { $in: deviceIds } },
    ];
  }

  const checkouts = await Checkout.find(filter)
    .populate('deviceId', DEVICE_FIELDS)
    .sort({ checkoutDate: -1 })
    .lean();
  res.json({ success: true, data: checkouts.map(formatCheckout) });
}

// The due date arrives as "YYYY-MM-DD" from the date picker.
function setDueDate(checkout, day) {
  if (!day) return; // the schema reports the missing field
  if (!isValidDay(day)) {
    checkout.invalidate('dueDate', 'Enter a valid return date');
  } else if (day < toISTDay()) {
    checkout.invalidate('dueDate', 'Return date cannot be in the past');
  } else {
    checkout.dueDate = endOfISTDay(day);
  }
}

export async function createCheckout(req, res) {
  const { deviceId, employeeName, employeeEmail, purpose, dueDate } = req.body ?? {};
  checkTextFields(req.body, ['employeeName', 'employeeEmail', 'purpose']);
  if (deviceId !== undefined && (typeof deviceId !== 'string' || !mongoose.isValidObjectId(deviceId))) {
    throw new ApiError(400, 'Invalid device ID');
  }

  const checkout = new Checkout({ deviceId, employeeName, employeeEmail, purpose });
  setDueDate(checkout, dueDate);
  await checkout.validate();

  await mongoose.connection.transaction(async (session) => {
    // Checkout and deletion must both write the device. MongoDB retries a
    // conflicting transaction so it sees the other operation's result.
    const device = await Device.findByIdAndUpdate(deviceId, { $inc: { __v: 1 } }, { session });
    if (!device) throw new ApiError(404, 'Device not found');
    if (device.underMaintenance) {
      throw new ApiError(409, 'This device is under maintenance and cannot be checked out.');
    }
    // The partial unique index still enforces one active checkout.
    await checkout.save({ session });
  });

  await checkout.populate('deviceId', DEVICE_FIELDS);
  res.status(201).json({ success: true, data: formatCheckout(checkout.toObject()) });
}

export async function returnCheckout(req, res) {
  const { returnCondition, remarks } = req.body ?? {};
  checkTextFields(req.body, ['remarks']);
  if (!['Good', 'Damaged'].includes(returnCondition)) {
    throw new ApiError(400, 'Return condition must be Good or Damaged');
  }

  const returned = await mongoose.connection.transaction(async (session) => {
    const checkout = await Checkout.findById(req.params.id).session(session);
    if (!checkout) throw new ApiError(404, 'Checkout not found');
    if (checkout.status !== 'active') {
      throw new ApiError(409, 'This device has already been returned.');
    }

    checkout.set({ status: 'returned', returnDate: new Date(), returnCondition, remarks });
    await checkout.save({ session });

    // The return and maintenance flag either both commit or both roll back.
    if (returnCondition === 'Damaged') {
      await Device.updateOne({ _id: checkout.deviceId }, { underMaintenance: true }, { session });
    }
    await checkout.populate('deviceId', DEVICE_FIELDS);
    if (!checkout.deviceId) throw new ApiError(409, 'The linked device is missing.');
    return checkout.toObject();
  });

  res.json({ success: true, data: formatCheckout(returned) });
}
