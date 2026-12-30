import mongoose from 'mongoose';
import { env } from './env.js';

// Returns the database name written in the MongoDB address, or an empty text.
export function getDatabaseName(uri = '') {
  const match = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export async function connectDatabase(uri = env.mongoUri) {
  const name = getDatabaseName(uri);
  if (!name) {
    throw new Error(
      'The database name is missing in MONGO_URI.\n' +
        'Add /laplearn after the server address, for example:\n' +
        '  mongodb://127.0.0.1:27017/laplearn\n' +
        '  mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/laplearn?retryWrites=true&w=majority'
    );
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  return name;
}
