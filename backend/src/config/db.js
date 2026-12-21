import mongoose from 'mongoose';
import env from './env.js';
import logger from './logger.js';

mongoose.set('strictQuery', true);

let cachedTransactionSupport = null;

export const connectDB = async (uri = env.MONGODB_URI) => {
  await mongoose.connect(uri);
  cachedTransactionSupport = null;
  const txSupported = await supportsTransactions();

  if (txSupported) {
    logger.info('MongoDB connected successfully (replica set — transactions enabled)');
  } else {
    logger.warn(
      'MongoDB connected in standalone mode (transactions unavailable). ' +
        'Using atomic conditional updates with compensating rollback. ' +
        'Use a replica set (MongoDB Atlas or rs0) in production.'
    );
  }
};

/**
 * Checks whether the active MongoDB deployment supports multi-document transactions
 * (replica set member or mongos router). Result is cached per connection.
 */
export const supportsTransactions = async () => {
  if (cachedTransactionSupport !== null) {
    return cachedTransactionSupport;
  }

  try {
    const info = await mongoose.connection.db.admin().command({ hello: 1 });
    cachedTransactionSupport = Boolean(info?.setName || info?.msg === 'isdbgrid');
  } catch {
    cachedTransactionSupport = false;
  }

  return cachedTransactionSupport;
};

export const isTransactionNotSupportedError = (error) =>
  error?.code === 20 ||
  /Transaction numbers are only allowed on a replica set member or mongos/i.test(
    error?.message || ''
  );

export const disconnectDB = async () => {
  cachedTransactionSupport = null;
  await mongoose.connection.close();
  logger.info('MongoDB connection closed');
};
