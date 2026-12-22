import { MongoMemoryReplSet } from 'mongodb-memory-server';

// Starts one temporary MongoDB server for the whole test run. It uses a random
// port and a temporary folder, so it can never touch your development data.
export default async function setup(project) {
  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  project.provide('mongoUri', mongo.getUri());
  return () => mongo.stop();
}
