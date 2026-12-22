import api from './api.js';

export const getCheckouts = (params) => api.get('/checkouts', { params });
export const createCheckout = (checkout) => api.post('/checkouts', checkout);
export const returnCheckout = (id, details) => api.patch(`/checkouts/${id}/return`, details);
