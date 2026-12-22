import api from './api.js';

export const getDevices = (params) => api.get('/devices', { params });
export const getDevice = (id) => api.get(`/devices/${id}`);
export const createDevice = (device) => api.post('/devices', device);
export const updateDevice = (id, changes) => api.put(`/devices/${id}`, changes);
export const deleteDevice = (id) => api.delete(`/devices/${id}`);
