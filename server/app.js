import express from 'express';
import cors from 'cors';
import { CLIENT_URL } from './config/env.js';
import deviceRoutes from './routes/deviceRoutes.js';
import checkoutRoutes from './routes/checkoutRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

// The app is separate from server.js so that tests can use it without a port.
const app = express();

app.use(cors({ origin: CLIENT_URL }));
app.use(express.json({ limit: '20kb' }));

app.use('/api/devices', deviceRoutes);
app.use('/api/checkouts', checkoutRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
