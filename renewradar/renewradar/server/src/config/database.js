import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

export async function connectDatabase(uri) {
  await mongoose.connect(uri);
  logger.info('database_connected');
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  logger.info('database_disconnected');
}
