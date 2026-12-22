import Device from '../models/Device.js';
import Checkout from '../models/Checkout.js';
import { formatCheckout, overdueFilter } from '../utils/status.js';
import { DAY_MS } from '../utils/dates.js';

const UPCOMING_DAYS = 7;
const RECENT_LIMIT = 6;

async function getStats(now) {
  const deviceIds = await Device.distinct('_id');
  const active = { status: 'active', deviceId: { $in: deviceIds } };
  const checkedOutIds = await Checkout.distinct('deviceId', active);
  const [total, maintenance, overdue] = await Promise.all([
    Device.countDocuments(),
    Device.countDocuments({ underMaintenance: true, _id: { $nin: checkedOutIds } }),
    Checkout.countDocuments({ ...active, ...overdueFilter(now) }),
  ]);
  const checkedOut = checkedOutIds.length;

  return { total, available: total - checkedOut - maintenance, checkedOut, maintenance, overdue };
}

// One checkout record holds up to two events: the checkout and the return.
// We take the newest of each and merge them into one list.
async function getRecentActivity() {
  const latest = (filter, dateField) =>
    Checkout.find(filter)
      .sort({ [dateField]: -1 })
      .limit(RECENT_LIMIT)
      .populate('deviceId', 'name assetId')
      .lean();

  const [checkouts, returns] = await Promise.all([
    latest({}, 'checkoutDate'),
    latest({ status: 'returned' }, 'returnDate'),
  ]);

  const toEvent = (type, dateField) => (checkout) => ({
    id: `${checkout._id}-${type}`,
    type,
    date: checkout[dateField],
    employeeName: checkout.employeeName,
    returnCondition: checkout.returnCondition,
    device: checkout.deviceId,
  });

  return [
    ...checkouts.map(toEvent('checkout', 'checkoutDate')),
    ...returns.map(toEvent('return', 'returnDate')),
  ]
    .sort((a, b) => b.date - a.date)
    .slice(0, RECENT_LIMIT);
}

async function getUpcomingReturns(now) {
  const limit = new Date(now.getTime() + UPCOMING_DAYS * DAY_MS);
  const checkouts = await Checkout.find({
    status: 'active',
    dueDate: { $gte: now, $lte: limit },
  })
    .sort({ dueDate: 1 })
    .populate('deviceId', 'name assetId')
    .lean();
  return checkouts.filter(checkout => checkout.deviceId).map(formatCheckout);
}

export async function getDashboard(req, res) {
  const now = new Date();
  const [stats, recentActivity, upcomingReturns] = await Promise.all([
    getStats(now),
    getRecentActivity(),
    getUpcomingReturns(now),
  ]);
  res.json({ success: true, data: { stats, recentActivity, upcomingReturns } });
}
