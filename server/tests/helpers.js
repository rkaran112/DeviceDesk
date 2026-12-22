import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, inject } from 'vitest';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import Checkout from '../models/Checkout.js';
import Counter from '../models/Counter.js';
import Device from '../models/Device.js';
import { DAY_MS, toISTDay } from '../utils/dates.js';

export const api = request(app);

// Each test file gets its own database, so files can run in parallel.
export function useTestDatabase() {
  beforeAll(() => {
    const uri = new URL(inject('mongoUri'));
    uri.pathname = '/devicedesk_test_' + randomUUID().slice(0, 8);
    return connectDB(uri.toString());
  });
  beforeEach(() => Promise.all([Device.deleteMany(), Checkout.deleteMany(), Counter.deleteMany()]));
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
}

export const daysFromNow = (days) => new Date(Date.now() + days * DAY_MS);
export const dayFromNow = (days) => toISTDay(daysFromNow(days));

let serial = 0;
export const deviceInput = (overrides = {}) => ({
  name: 'Google Pixel 8',
  brand: 'Google',
  category: 'Phone',
  serialNumber: `SN-${++serial}`,
  ...overrides,
});

export const checkoutInput = (deviceId, overrides = {}) => ({
  deviceId,
  employeeName: 'Asha Pillai',
  employeeEmail: 'asha@example.com',
  purpose: 'Regression testing',
  dueDate: dayFromNow(3),
  ...overrides,
});

export async function addDevice(overrides) {
  const res = await api.post('/api/devices').send(deviceInput(overrides)).expect(201);
  return res.body.data;
}

export async function addCheckout(deviceId, overrides) {
  const res = await api.post('/api/checkouts').send(checkoutInput(deviceId, overrides)).expect(201);
  return res.body.data;
}

// The API refuses past due dates, so overdue records are written directly.
export const addOverdueCheckout = (deviceId) =>
  Checkout.create({
    ...checkoutInput(deviceId),
    checkoutDate: daysFromNow(-5),
    dueDate: daysFromNow(-1),
  });

export const returnDevice = (checkoutId, body = { returnCondition: 'Good' }) =>
  api.patch(`/api/checkouts/${checkoutId}/return`).send(body);
