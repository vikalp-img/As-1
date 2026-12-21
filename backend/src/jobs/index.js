import cron from 'node-cron';
import env from '../config/env.js';
import logger from '../config/logger.js';
import { expirePendingOrders } from './orderExpiry.job.js';

const scheduledTasks = [];

export const startJobs = () => {
  if (!env.CRON_ENABLED || env.IS_TEST) {
    logger.info('Background cron jobs disabled');
    return;
  }

  const expiryTask = cron.schedule(env.ORDER_EXPIRY_CRON, async () => {
    try {
      await expirePendingOrders();
    } catch (error) {
      logger.error('Pending-order expiry job failed', { message: error.message });
    }
  });

  scheduledTasks.push(expiryTask);
  logger.info('Background cron jobs started', {
    orderExpiryCron: env.ORDER_EXPIRY_CRON,
    orderExpiryMinutes: env.ORDER_EXPIRY_MINUTES
  });
};

export const stopJobs = () => {
  while (scheduledTasks.length > 0) {
    const task = scheduledTasks.pop();
    task.stop();
  }
  logger.info('Background cron jobs stopped');
};
