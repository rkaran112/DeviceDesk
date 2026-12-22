import { describe, expect, it, vi } from 'vitest';
import Checkout from '../models/Checkout.js';
import Device from '../models/Device.js';
import { endOfISTDay, isValidDay, toISTDay } from '../utils/dates.js';
import {
  addCheckout,
  addDevice,
  addOverdueCheckout,
  api,
  checkoutInput,
  dayFromNow,
  returnDevice,
  useTestDatabase,
} from './helpers.js';

useTestDatabase();

const checkOut = (deviceId, overrides) =>
  api.post('/api/checkouts').send(checkoutInput(deviceId, overrides));

describe('checking out a device', () => {
  it('checks out an available device', async () => {
    const device = await addDevice();
    const res = await checkOut(device._id);

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ status: 'active', displayStatus: 'active' });
    expect(res.body.data.device.assetId).toBe(device.assetId);
    expect(Date.now() - new Date(res.body.data.checkoutDate)).toBeLessThan(5000);

    const after = await api.get(`/api/devices/${device._id}`);
    expect(after.body.data.status).toBe('checked_out');
  });

  it('rejects a device that is already checked out', async () => {
    const device = await addDevice();
    await addCheckout(device._id);
    const res = await checkOut(device._id);

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('This device has already been checked out.');
  });

  it('allows only one of two simultaneous checkouts', async () => {
    const device = await addDevice();

    const responses = await Promise.all([
      checkOut(device._id, { employeeName: 'First Person' }),
      checkOut(device._id, { employeeName: 'Second Person' }),
    ]);

    expect(responses.map((res) => res.status).sort()).toEqual([201, 409]);
    const loser = responses.find((res) => res.status === 409);
    expect(loser.body.message).toBe('This device has already been checked out.');
    expect(await Checkout.countDocuments({ deviceId: device._id, status: 'active' })).toBe(1);
  });

  it('is protected by the database index, not only by application code', async () => {
    const device = await addDevice();
    const record = checkoutInput(device._id, { dueDate: new Date() });
    await Checkout.create(record);
    await expect(Checkout.create(record)).rejects.toMatchObject({ code: 11000 });
  });

  it('rejects past, malformed and missing due dates', async () => {
    const device = await addDevice();
    const cases = [
      [dayFromNow(-1), 'Return date cannot be in the past'],
      ['2099-02-31', 'Enter a valid return date'],
      ['tomorrow', 'Enter a valid return date'],
      [undefined, 'Expected return date is required'],
    ];
    for (const [dueDate, message] of cases) {
      const res = await checkOut(device._id, { dueDate });
      expect(res.status).toBe(400);
      expect(res.body.errors.dueDate).toBe(message);
    }
    expect(await Checkout.countDocuments()).toBe(0);
  });

  it('accepts a return on the same day', async () => {
    const device = await addDevice();
    await checkOut(device._id, { dueDate: dayFromNow(0) }).expect(201);
  });

  it('rejects an invalid email and missing fields', async () => {
    const device = await addDevice();
    const res = await checkOut(device._id, { employeeEmail: 'asha@', employeeName: ' ', purpose: '' });

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual({
      employeeEmail: 'Enter a valid email address',
      employeeName: 'Employee name is required',
      purpose: 'Purpose is required',
    });
  });

  it('rejects invalid and unknown device IDs', async () => {
    await checkOut('not-an-id').expect(400);
    await checkOut({ $ne: null }).expect(400);
    await checkOut('507f1f77bcf86cd799439011').expect(404);
  });

  it('rejects malformed emails and accepts plus signs and apostrophes', async () => {
    const device = await addDevice();
    for (const employeeEmail of ['x@bad..com', 'x@-bad.com', 'x..y@example.com']) {
      await checkOut(device._id, { employeeEmail }).expect(400);
    }
    await checkOut(device._id, { employeeEmail: 'alex.qa+lab@example.org' }).expect(201);
    const otherDevice = await addDevice();
    await checkOut(otherDevice._id, { employeeEmail: "a.o'brien@example.org" }).expect(201);
  });

  it('rejects non-text borrower fields and remarks', async () => {
    const device = await addDevice();
    await checkOut(device._id, { employeeName: true }).expect(400);
    await checkOut(device._id, { purpose: 5 }).expect(400);
    const checkout = await addCheckout(device._id);
    await returnDevice(checkout._id, { returnCondition: 'Good', remarks: 42 }).expect(400);
  });
});

describe('returning a device', () => {
  it('returns a device and keeps the record', async () => {
    const device = await addDevice();
    const checkout = await addCheckout(device._id);
    const res = await returnDevice(checkout._id, { returnCondition: 'Good', remarks: 'With charger' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      status: 'returned',
      returnCondition: 'Good',
      remarks: 'With charger',
      employeeName: 'Asha Pillai',
    });
    expect(res.body.data.returnDate).not.toBeNull();

    await checkOut(device._id).expect(201);
    expect(await Checkout.countDocuments({ deviceId: device._id })).toBe(2);
  });

  it('rejects a second return of the same checkout', async () => {
    const device = await addDevice();
    const checkout = await addCheckout(device._id);

    const responses = await Promise.all([returnDevice(checkout._id), returnDevice(checkout._id)]);
    expect(responses.map((res) => res.status).sort()).toEqual([200, 409]);
    await returnDevice(checkout._id).expect(409);
  });

  it('only the winning return can change maintenance status', async () => {
    const device = await addDevice();
    const checkout = await addCheckout(device._id);
    const results = await Promise.all([
      returnDevice(checkout._id, { returnCondition: 'Good' }),
      returnDevice(checkout._id, { returnCondition: 'Damaged' }),
    ]);
    expect(results.map(r => r.status).sort()).toEqual([200, 409]);
    const winner = results.find(r => r.status === 200).body.data.returnCondition;
    const stored = await Device.findById(device._id);
    expect(stored.underMaintenance).toBe(winner === 'Damaged');
    expect((await Checkout.findById(checkout._id)).returnCondition).toBe(winner);
  });

  it('rolls back the return if the maintenance write fails', async () => {
    const device = await addDevice();
    const checkout = await addCheckout(device._id);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Device, 'updateOne').mockRejectedValueOnce(new Error('Write failed'));
    await returnDevice(checkout._id, { returnCondition: 'Damaged', remarks: 'Cracked screen' }).expect(500);

    const afterFailure = await Checkout.findById(checkout._id);
    expect(afterFailure.status).toBe('active');
    expect(afterFailure.returnDate).toBeNull();
    expect(afterFailure.returnCondition).toBeUndefined();
    expect(afterFailure.remarks).toBeUndefined();
    expect((await Device.findById(device._id)).underMaintenance).toBe(false);

    await returnDevice(checkout._id, { returnCondition: 'Damaged' }).expect(200);
  });

  it('rejects an unknown return condition', async () => {
    const device = await addDevice();
    const checkout = await addCheckout(device._id);
    await returnDevice(checkout._id, { returnCondition: 'Lost' }).expect(400);
    await returnDevice(checkout._id, {}).expect(400);
  });

  it('blocks checkout after a damaged return until the device is marked ready', async () => {
    const device = await addDevice();
    const checkout = await addCheckout(device._id);
    await returnDevice(checkout._id, { returnCondition: 'Damaged' }).expect(200);

    const blocked = await checkOut(device._id);
    expect(blocked.status).toBe(409);
    expect(blocked.body.message).toMatch(/under maintenance/);

    await api.put(`/api/devices/${device._id}`).send({ underMaintenance: false }).expect(200);
    await checkOut(device._id).expect(201);
  });
});

describe('borrowing history', () => {
  it('detects overdue checkouts and filters by status', async () => {
    const [late, onTime, done] = [await addDevice(), await addDevice(), await addDevice()];
    await addOverdueCheckout(late._id);
    await addCheckout(onTime._id);
    await returnDevice((await addCheckout(done._id))._id).expect(200);
    const list = async (status) => (await api.get(`/api/checkouts?status=${status}`)).body.data;

    const overdue = await list('overdue');
    expect(overdue).toHaveLength(1);
    expect(overdue[0].displayStatus).toBe('overdue');
    expect(overdue[0].device._id).toBe(late._id);
    expect(await list('active')).toHaveLength(2);
    expect(await list('returned')).toHaveLength(1);
    expect(await list('')).toHaveLength(3);
  });

  it('searches by employee, device name and asset ID', async () => {
    const device = await addDevice({ name: 'iPhone 15' });
    await addCheckout(device._id, { employeeName: 'Meera Das' });
    await addCheckout((await addDevice())._id);

    for (const search of ['meera', 'iphone', device.assetId]) {
      const res = await api.get('/api/checkouts').query({ search });
      expect(res.body.data.map((checkout) => checkout.employeeName)).toEqual(['Meera Das']);
    }
  });
});

describe('IST due dates', () => {
  it('treats a device as due at the end of the day in IST', () => {
    expect(endOfISTDay('2026-03-10').toISOString()).toBe('2026-03-10T18:29:59.999Z');
    expect(toISTDay(new Date('2026-03-10T18:29:59.999Z'))).toBe('2026-03-10');
    expect(toISTDay(new Date('2026-03-10T18:30:00.000Z'))).toBe('2026-03-11');
    expect(isValidDay('2028-02-29')).toBe(true);
    expect(isValidDay('2026-02-29')).toBe(false);
  });
});
