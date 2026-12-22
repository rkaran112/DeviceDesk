import { expect, it, vi } from 'vitest';
import Device from '../models/Device.js';
import {
  addCheckout,
  addDevice,
  addOverdueCheckout,
  api,
  dayFromNow,
  returnDevice,
  useTestDatabase,
} from './helpers.js';

useTestDatabase();

it('calculates statistics, activity and upcoming returns from the records', async () => {
  const devices = [];
  for (let i = 0; i < 5; i += 1) devices.push(await addDevice());
  const [, soon, later, late, damaged] = devices;

  await addCheckout(soon._id, { dueDate: dayFromNow(2) });
  await addCheckout(later._id, { dueDate: dayFromNow(30) });
  await addOverdueCheckout(late._id);
  const checkout = await addCheckout(damaged._id);
  await returnDevice(checkout._id, { returnCondition: 'Damaged' }).expect(200);

  const { data } = (await api.get('/api/dashboard').expect(200)).body;

  expect(data.stats).toEqual({ total: 5, available: 1, checkedOut: 3, maintenance: 1, overdue: 1 });
  expect(data.recentActivity[0]).toMatchObject({ type: 'return', returnCondition: 'Damaged' });
  expect(data.upcomingReturns.map((item) => item.device._id)).toEqual([soon._id]);
});

it('hides internal details when something unexpected fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(Device, 'countDocuments').mockRejectedValueOnce(new Error('secret connection string'));

  const res = await api.get('/api/dashboard');

  expect(res.status).toBe(500);
  expect(JSON.stringify(res.body)).not.toContain('secret');
});

it('returns 404 as JSON for unknown routes', async () => {
  const res = await api.get('/api/nothing');
  expect(res.status).toBe(404);
  expect(res.body.success).toBe(false);
});

it('excludes missing devices from availability counts and upcoming actions', async () => {
  const device = await addDevice();
  await addCheckout(device._id);
  await Device.deleteOne({ _id: device._id }); // simulate an old broken reference
  const { data } = (await api.get('/api/dashboard').expect(200)).body;
  expect(data.stats).toEqual({ total: 0, available: 0, checkedOut: 0, maintenance: 0, overdue: 0 });
  expect(data.upcomingReturns).toHaveLength(0);
  expect(data.recentActivity[0].device).toBeNull();
});
