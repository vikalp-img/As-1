import mongoose from 'mongoose';
import env from './env.js';
import logger from './logger.js';

mongoose.set('strictQuery', true);

export const connectDB = async (uri = env.MONGODB_URI) => {
  await mongoose.connect(uri);
  logger.info('MongoDB connected successfully');
};

export const disconnectDB = async () => {
  await mongoose.connection.close();
  logger.info('MongoDB connection closed');
};
