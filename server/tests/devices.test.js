import mongoose from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import Checkout from '../models/Checkout.js';
import Device from '../models/Device.js';
import {
  addCheckout,
  addDevice,
  api,
  checkoutInput,
  deviceInput,
  returnDevice,
  useTestDatabase,
} from './helpers.js';

useTestDatabase();

describe('creating devices', () => {
  it('creates a device with a generated asset ID', async () => {
    const res = await api.post('/api/devices').send(deviceInput({ name: 'iPhone 15' }));

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ name: 'iPhone 15', assetId: 'DD-0001', status: 'available' });
    expect(await Device.countDocuments()).toBe(1);
  });

  it('gives different asset IDs to devices added at the same time', async () => {
    const devices = await Promise.all([addDevice(), addDevice(), addDevice()]);
    expect(new Set(devices.map((device) => device.assetId)).size).toBe(3);
  });

  it('rejects a duplicate serial number, ignoring letter case', async () => {
    await addDevice({ serialNumber: 'ABC123' });
    const res = await api.post('/api/devices').send(deviceInput({ serialNumber: 'abc123' }));

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('A device with this serial number already exists.');
  });

  it('rejects missing required fields', async () => {
    const res = await api.post('/api/devices').send({ name: 'iPhone 15' });

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.errors).sort()).toEqual(['brand', 'category', 'serialNumber']);
    expect(await Device.countDocuments()).toBe(0);
  });

  it('rejects malformed JSON without exposing internal details', async () => {
    const res = await api.post('/api/devices').type('json').send('{"name":');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ success: false, message: 'Request body is not valid JSON' });
  });
});

describe('reading devices', () => {
  it('returns only available devices when asked', async () => {
    const free = await addDevice();
    const borrowed = await addDevice();
    const damaged = await addDevice();
    await addCheckout(borrowed._id);
    await Device.updateOne({ _id: damaged._id }, { underMaintenance: true });

    const res = await api.get('/api/devices?status=available');

    expect(res.status).toBe(200);
    expect(res.body.data.map((device) => device._id)).toEqual([free._id]);
  });

  it('searches by name, asset ID and serial number, and filters by category', async () => {
    await addDevice({ name: 'iPad Air', category: 'Tablet', serialNumber: 'TAB-9' });
    await addDevice({ name: 'Pixel (test)', serialNumber: 'PIX-1' });
    const names = async (query) =>
      (await api.get(`/api/devices?${query}`).expect(200)).body.data.map((device) => device.name);

    expect(await names('search=ipad')).toEqual(['iPad Air']);
    expect(await names('search=DD-0002')).toEqual(['Pixel (test)']);
    expect(await names('search=tab-9')).toEqual(['iPad Air']);
    expect(await names('category=Tablet')).toEqual(['iPad Air']);
    // "(" is a special regex character and must be treated as plain text.
    expect(await names('search=(')).toEqual(['Pixel (test)']);
  });

  it('returns 400 for an invalid ID and 404 for an unknown ID', async () => {
    const invalid = await api.get('/api/devices/not-an-id');
    expect(invalid.status).toBe(400);
    expect(invalid.body.message).toBe('Invalid ID format');

    const unknown = await api.get(`/api/devices/${new mongoose.Types.ObjectId()}`);
    expect(unknown.status).toBe(404);
  });
});

describe('editing devices', () => {
  it('updates a device but never its asset ID', async () => {
    const device = await addDevice();
    const res = await api
      .put(`/api/devices/${device._id}`)
      .send({ name: 'Pixel 8 Pro', assetId: 'DD-9999' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ name: 'Pixel 8 Pro', assetId: device.assetId });
  });

  it('refuses to clear maintenance while the device is checked out', async () => {
    const device = await addDevice();
    await addCheckout(device._id);
    const res = await api.put(`/api/devices/${device._id}`).send({ underMaintenance: false });
    expect(res.status).toBe(409);
  });
});

describe('deleting devices', () => {
  it('deletes a device that was never borrowed', async () => {
    const device = await addDevice();
    await api.delete(`/api/devices/${device._id}`).expect(200);
    expect(await Device.countDocuments()).toBe(0);
  });

  it('refuses to delete a device with borrowing history', async () => {
    const device = await addDevice();
    const checkout = await addCheckout(device._id);
    await returnDevice(checkout._id).expect(200);

    const res = await api.delete(`/api/devices/${device._id}`);

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/borrowing history/);
    expect(await Device.countDocuments()).toBe(1);
  });

  it('keeps the device if checkout commits between the history check and delete', async () => {
    const device = await addDevice();
    const realDelete = Device.deleteOne.bind(Device);
    vi.spyOn(Device, 'deleteOne').mockImplementationOnce(async (filter, options) => {
      await addCheckout(device._id);
      return realDelete(filter, options);
    });
    await api.delete('/api/devices/' + device._id).expect(409);
    await api.post('/api/devices').send(deviceInput({ serialNumber: device.serialNumber })).expect(409);
    expect((await Device.findById(device._id)).assetId).toBe(device.assetId);
    expect(await Checkout.countDocuments({ deviceId: device._id })).toBe(1);
  });

  it('deletes an unused device only once and rejects late checkouts', async () => {
    const device = await addDevice();
    const remove = () => api.delete('/api/devices/' + device._id);
    const results = await Promise.all([remove(), remove()]);
    expect(results.map(r => r.status).sort()).toEqual([200, 404]);
    await api.post('/api/checkouts').send(checkoutInput(device._id)).expect(404);
    expect(await Checkout.countDocuments()).toBe(0);
  });
});

it('rejects invalid device field types on create and edit', async () => {
  await api.post('/api/devices').send(deviceInput({ name: true, brand: 1 })).expect(400);
  const device = await addDevice();
  await api.put('/api/devices/' + device._id).send({ serialNumber: 42 }).expect(400);
});

it('rejects unknown filters but accepts blank filters', async () => {
  const invalid = await api.get('/api/checkouts?status=banana').expect(400);
  expect(invalid.body).toEqual({ success: false, message: 'Invalid checkout status filter' });
  await api.get('/api/devices?status=typo').expect(400);
  await api.get('/api/devices?category=typo').expect(400);
  await api.get('/api/checkouts?status=').expect(200);
  await api.get('/api/devices?status=&category=').expect(200);
});

it('filters checked-out and maintenance devices separately', async () => {
  const borrowed = await addDevice();
  const damaged = await addDevice();
  await addDevice();
  await addCheckout(borrowed._id);
  const loan = await addCheckout(damaged._id);
  await returnDevice(loan._id, { returnCondition: 'Damaged' }).expect(200);
  for (const [status, device] of [['checked_out', borrowed], ['maintenance', damaged]]) {
    const res = await api.get('/api/devices').query({ status }).expect(200);
    expect(res.body.data.map(d => d._id)).toEqual([device._id]);
  }
});
