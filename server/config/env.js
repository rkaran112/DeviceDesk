import path from 'node:path';
import dotenv from 'dotenv';

// One .env file in the project root is shared by the server and the client.
dotenv.config({ path: path.join(import.meta.dirname, '../../.env'), quiet: true });

export const PORT = process.env.PORT || 5001;
export const MONGODB_URI = process.env.MONGODB_URI;
export const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
