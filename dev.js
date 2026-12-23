import concurrently from 'concurrently';
import { MONGODB_URI } from './server/config/env.js';
import { startLocalDb } from './server/scripts/localDb.js';

if (!MONGODB_URI) {
  console.error('Copy .env.example to .env before starting DeviceDesk.');
  process.exit(1);
}

// Only manage the bundled database when using the default local configuration.
const useLocalDb = MONGODB_URI === 'mongodb://127.0.0.1:27017/devicedesk';
const stopDb = useLocalDb ? await startLocalDb() : null;

try {
  const { result } = concurrently(
    [
      { name: 'api', cwd: 'server', command: 'node --run dev' },
      { name: 'web', cwd: 'client', command: 'node --run dev' },
    ],
    { killOthersOn: ['success', 'failure'] }
  );
  await result;
} catch (error) {
  // Child commands already print their errors in the shared terminal.
  if (error instanceof Error) console.error(error.message);
  process.exitCode = 1;
} finally {
  await stopDb?.();
}
