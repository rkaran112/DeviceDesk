// GitHub Pages only. The main branch uses the Express and MongoDB API.
import { DEVICES, CHECKOUTS } from '../../../server/scripts/sampleData.js';
import { DAY_MS, endOfISTDay, isValidDay, toISTDay } from '../../../server/utils/dates.js';
import { getCheckoutStatus, getDeviceStatus } from '../../../server/utils/status.js';
import { validEmail } from '../../../server/utils/email.js';
import { CATEGORIES } from '../utils/constants.js';

const KEY = 'devicedesk-demo-v1';
const assetId = n => 'DD-' + String(n).padStart(4, '0');
const daysFromNow = n => new Date(Date.now() + n * DAY_MS);

function sampleData() {
  const devices = DEVICES.map(([name, brand, category, serialNumber], i) => ({
    _id: assetId(i + 1), assetId: assetId(i + 1), name, brand, category, serialNumber,
    underMaintenance: false, createdAt: daysFromNow(i - 60),
  }));
  const checkouts = CHECKOUTS.map(([i, employeeName, employeeEmail, purpose, out, due, back, returnCondition, remarks], n) => {
    if (returnCondition === 'Damaged') devices[i].underMaintenance = true;
    return {
      _id: 'loan-' + n, deviceId: devices[i]._id, employeeName, employeeEmail, purpose,
      checkoutDate: daysFromNow(out), dueDate: endOfISTDay(toISTDay(daysFromNow(due))),
      status: back === undefined ? 'active' : 'returned',
      returnDate: back === undefined ? null : daysFromNow(back), returnCondition, remarks,
    };
  });
  return { devices, checkouts, lastAsset: devices.length };
}

function read() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)) || sampleData();
  } catch {
    return sampleData();
  }
}

let db = read();
function save() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // Storage may be disabled. The demo still works until a refresh.
  }
}
save();

export function resetDemo() {
  if (!window.confirm('Reset the sample data and discard your changes in this tab?')) return;
  db = sampleData();
  save();
  window.location.hash = '/';
  window.location.reload();
}

function deviceById(id) {
  const device = db.devices.find(d => d._id === id);
  if (!device) throw new Error('Device not found');
  return device;
}

function devicesAndLoans() {
  const loans = db.checkouts.map(loan => ({
    ...loan, device: deviceById(loan.deviceId),
    displayStatus: getCheckoutStatus({ ...loan, dueDate: new Date(loan.dueDate) }),
  })).sort((a, b) => new Date(b.checkoutDate) - new Date(a.checkoutDate));
  const devices = db.devices.map(device => {
    const activeCheckout = loans.find(l => l.deviceId === device._id && l.status === 'active');
    return { ...device, activeCheckout, status: getDeviceStatus(device, activeCheckout) };
  });
  return { devices, loans };
}

function dashboard(devices, loans) {
  const count = status => devices.filter(d => d.status === status).length;
  const stats = {
    total: devices.length, available: count('available'), checkedOut: count('checked_out'),
    maintenance: count('maintenance'), overdue: loans.filter(l => l.displayStatus === 'overdue').length,
  };
  const recentActivity = loans.flatMap(loan => {
    const events = [{ ...loan, id: loan._id + '-out', type: 'checkout', date: loan.checkoutDate }];
    if (loan.returnDate) events.push({ ...loan, id: loan._id + '-in', type: 'return', date: loan.returnDate });
    return events;
  }).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);
  const upcomingReturns = loans.filter(l => l.displayStatus === 'active' && new Date(l.dueDate) <= daysFromNow(7))
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  return { stats, recentActivity, upcomingReturns };
}

function get(path, { params = {} } = {}) {
  const { devices, loans } = devicesAndLoans();
  const { search = '', category, status } = params;
  const matches = (...items) => items.some(s => s.toLowerCase().includes(search.trim().toLowerCase()));
  if (path === '/dashboard') return dashboard(devices, loans);
  if (path === '/devices') return devices.filter(d =>
    (!status || d.status === status) && (!category || d.category === category) &&
    matches(d.name, d.assetId, d.serialNumber));
  if (path === '/checkouts') return loans.filter(l =>
    (!status || l.status === status || l.displayStatus === status) &&
    matches(l.employeeName, l.employeeEmail, l.device.name, l.device.assetId));
  const id = path.split('/')[2];
  const device = devices.find(d => d._id === id);
  if (!device) throw new Error('Device not found');
  return { ...device, history: loans.filter(l => l.deviceId === id) };
}

function validate(fields) {
  const errors = Object.fromEntries(Object.entries(fields).filter(([, msg]) => msg));
  if (Object.keys(errors).length) throw Object.assign(new Error('Check the form'), { fields: errors });
}

function saveDevice(data, id) {
  const current = id ? deviceById(id) : null;
  if (current && data.underMaintenance === false) {
    current.underMaintenance = false;
    save();
    return current;
  }
  const name = data.name.trim(), brand = data.brand.trim(), serialNumber = data.serialNumber.trim().toUpperCase();
  validate({
    name: !name && 'Device name is required', brand: !brand && 'Brand is required',
    category: !CATEGORIES.includes(data.category) && 'Choose a valid category',
    serialNumber: !serialNumber ? 'Serial number is required' :
      db.devices.some(d => d.serialNumber === serialNumber && d._id !== id) && 'This serial number is already in use.',
  });
  const device = current || { _id: assetId(++db.lastAsset), createdAt: new Date(), underMaintenance: false };
  Object.assign(device, { name, brand, category: data.category, serialNumber, assetId: device._id });
  if (!current) db.devices.push(device);
  save();
  return device;
}

function checkout(data) {
  const employeeName = data.employeeName.trim(), employeeEmail = data.employeeEmail.trim().toLowerCase();
  const purpose = data.purpose.trim();
  validate({
    deviceId: !data.deviceId && 'Select a device', employeeName: !employeeName && 'Employee name is required',
    employeeEmail: !validEmail(employeeEmail) && 'Enter a valid email address',
    purpose: !purpose && 'Purpose is required',
    dueDate: (!isValidDay(data.dueDate) || data.dueDate < toISTDay()) && 'Choose today or a later date',
  });
  const device = deviceById(data.deviceId);
  if (device.underMaintenance || db.checkouts.some(l => l.deviceId === device._id && l.status === 'active')) {
    throw new Error('This device is not available for checkout.');
  }
  const loan = { _id: crypto.randomUUID(), deviceId: device._id, employeeName, employeeEmail, purpose,
    checkoutDate: new Date(), dueDate: endOfISTDay(data.dueDate), status: 'active', returnDate: null };
  db.checkouts.push(loan);
  save();
  return { ...loan, device };
}

function returnDevice(path, { returnCondition, remarks }) {
  const loan = db.checkouts.find(l => l._id === path.split('/')[2]);
  if (!loan || loan.status !== 'active') throw new Error('This checkout is no longer active.');
  if (!['Good', 'Damaged'].includes(returnCondition)) throw new Error('Select a return condition.');
  const device = deviceById(loan.deviceId);
  Object.assign(loan, { status: 'returned', returnCondition, remarks: remarks.trim(), returnDate: new Date() });
  device.underMaintenance = returnCondition === 'Damaged';
  save();
  return { ...loan, device };
}

function deleteDevice(path) {
  const id = path.split('/')[2];
  if (db.checkouts.some(l => l.deviceId === id)) throw new Error('This device has borrowing history and cannot be deleted. Its records must be kept.');
  db.devices = db.devices.filter(d => d._id !== id);
  save();
}

export default {
  get,
  post: (path, data) => path === '/devices' ? saveDevice(data) : checkout(data),
  put: (path, data) => saveDevice(data, path.split('/')[2]),
  patch: returnDevice,
  delete: deleteDevice,
};
