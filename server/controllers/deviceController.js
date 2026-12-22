import mongoose from 'mongoose';
import { checkFilter, checkTextFields } from '../utils/validation.js';
import Device, { CATEGORIES } from '../models/Device.js';
import Checkout from '../models/Checkout.js';
import { nextAssetId } from '../models/Counter.js';
import ApiError from '../utils/ApiError.js';
import { containsText } from '../utils/search.js';
import { formatCheckout, formatDevice } from '../utils/status.js';

const EDITABLE_FIELDS = ['name', 'brand', 'category', 'serialNumber'];
const HISTORY_MESSAGE =
  'This device has borrowing history and cannot be deleted. Its records must be kept.';

// Copies only the allowed fields, so a client cannot set assetId or createdAt.
function pickDeviceFields(body = {}) {
  checkTextFields(body, EDITABLE_FIELDS);
  const fields = {};
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) fields[field] = body[field];
  }
  return fields;
}

async function findDeviceOrFail(id) {
  const device = await Device.findById(id);
  if (!device) throw new ApiError(404, 'Device not found');
  return device;
}

export async function getDevices(req, res) {
  const { search, status, category } = req.query;

  checkFilter(status, ['available', 'checked_out', 'maintenance'], 'device status');
  checkFilter(category, CATEGORIES, 'category');

  const activeCheckouts = await Checkout.find({ status: 'active' }).lean();
  const checkedOutIds = activeCheckouts.map((checkout) => checkout.deviceId);

  const filter = {};
  if (search) {
    const text = containsText(search);
    filter.$or = [{ name: text }, { assetId: text }, { serialNumber: text }];
  }
  if (category) filter.category = category;

  if (status === 'checked_out') {
    filter._id = { $in: checkedOutIds };
  } else if (status === 'available' || status === 'maintenance') {
    filter._id = { $nin: checkedOutIds };
    filter.underMaintenance = status === 'maintenance';
  }

  const devices = await Device.find(filter).sort({ assetId: 1 }).lean();

  const checkoutByDevice = new Map(
    activeCheckouts.map((checkout) => [String(checkout.deviceId), checkout])
  );
  const data = devices.map((device) =>
    formatDevice(device, checkoutByDevice.get(String(device._id)))
  );
  res.json({ success: true, data });
}

export async function getDevice(req, res) {
  const device = await findDeviceOrFail(req.params.id);
  const history = await Checkout.find({ deviceId: device._id })
    .populate('deviceId', 'name assetId')
    .sort({ checkoutDate: -1 })
    .lean();
  const activeCheckout = history.find((checkout) => checkout.status === 'active');

  res.json({
    success: true,
    data: {
      ...formatDevice(device.toObject(), activeCheckout),
      history: history.map(formatCheckout),
    },
  });
}

export async function createDevice(req, res) {
  const device = new Device(pickDeviceFields(req.body));

  // Check the form fields first so that a bad request does not use up a number.
  await device.validate(EDITABLE_FIELDS);
  device.assetId = await nextAssetId();
  await device.save();

  res.status(201).json({ success: true, data: formatDevice(device.toObject()) });
}

export async function updateDevice(req, res) {
  const device = await findDeviceOrFail(req.params.id);
  const activeCheckout = await Checkout.findOne({ deviceId: device._id, status: 'active' }).lean();
  const underMaintenance = req.body?.underMaintenance;

  if (underMaintenance !== undefined) {
    if (underMaintenance !== false) {
      throw new ApiError(400, 'A device enters maintenance only when it is returned damaged');
    }
    if (activeCheckout) {
      throw new ApiError(409, 'Return this device before marking it ready');
    }
    device.underMaintenance = false;
  }

  device.set(pickDeviceFields(req.body));
  await device.save();

  res.json({ success: true, data: formatDevice(device.toObject(), activeCheckout) });
}

export async function deleteDevice(req, res) {
  const deviceId = req.params.id;

  await mongoose.connection.transaction(async (session) => {
    if (await Checkout.exists({ deviceId }).session(session)) {
      throw new ApiError(409, HISTORY_MESSAGE);
    }
    const result = await Device.deleteOne({ _id: deviceId }, { session });
    if (!result.deletedCount) throw new ApiError(404, 'Device not found');
  });

  res.json({ success: true, data: { _id: deviceId } });
}
