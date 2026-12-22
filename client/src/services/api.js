import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
  timeout: 10000,
});

// Every API response looks like { success, data } or { success, message, errors }.
// Unwrap it here so that pages receive plain data or an Error they can show.
api.interceptors.response.use(
  (response) => response.data.data,
  (error) => {
    const body = error.response?.data;
    const readable = new Error(
      body?.message || 'Cannot reach the server. Check that the API is running and try again.'
    );
    readable.fields = body?.errors;
    return Promise.reject(readable);
  }
);

export default api;
