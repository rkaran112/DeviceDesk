import app from './app.js';
import { connectDB } from './config/db.js';
import { MONGODB_URI, PORT } from './config/env.js';

try {
  await connectDB(MONGODB_URI);

  // There is no login, so the API listens on this computer only.
  const server = app.listen(PORT, '127.0.0.1', () => {
    console.log(`DeviceDesk API running at http://localhost:${PORT}/api`);
  });
  server.on('error', (error) => {
    console.error(`Could not start the server: ${error.message}`);
    process.exit(1);
  });
} catch (error) {
  console.error(`Could not connect to MongoDB: ${error.message}`);
  process.exit(1);
}
