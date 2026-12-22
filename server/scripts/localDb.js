import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

const dbPath = path.join(import.meta.dirname, '../.data');
const port = Number(process.env.MONGO_PORT || 27017);
const host = '127.0.0.1:' + port;
const replSet = 'devicedesk';
fs.mkdirSync(dbPath, { recursive: true });

console.log('Starting local MongoDB (the first run downloads it)...');
const mongo = await MongoMemoryServer.create({
  // On Windows let the helper handle Ctrl+C and shut down MongoDB once.
  spawn: { detached: process.platform === 'win32', windowsHide: true },
  instance: { port, portGeneration: false, dbPath, replSet, storageEngine: 'wiredTiger', launchTimeout: 90_000 },
});

// A replica set is needed for transactions. Its configuration persists in .data.
async function startReplicaSet() {
  const uri = mongo.getUri('devicedesk');
  const client = await mongoose.mongo.MongoClient.connect(uri, { directConnection: true });
  try {
    const admin = client.db('admin');
    const hello = await admin.command({ hello: 1 });
    if (!hello.setName) {
      await admin.command({ replSetInitiate: { _id: replSet, members: [{ _id: 0, host }] } });
    }
  } finally {
    await client.close();
  }

  // Wait for the member to become writable before telling the user it is ready.
  await mongoose.connect(uri, { replicaSet: replSet });
  await mongoose.disconnect();
  console.log('MongoDB is ready at ' + uri);
  console.log('Keep this terminal open. Press Ctrl+C to stop.');
}

async function stop() {
  await mongo.stop({ doCleanup: false });
}

process.once('SIGINT', stop);
process.once('SIGTERM', stop);

try {
  await startReplicaSet();
} catch (error) {
  console.error('Could not start MongoDB:', error.message);
  await stop();
  process.exitCode = 1;
}
