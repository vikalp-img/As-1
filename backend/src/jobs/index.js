import env from '../config/env.js';
import logger from '../config/logger.js';

const scheduledTasks = [];

export const startJobs = () => {
  if (!env.CRON_ENABLED || env.IS_TEST) {
    logger.info('Background cron jobs disabled');
    return;
  }
  logger.info('Background cron jobs initialized', { count: scheduledTasks.length });
};

export const stopJobs = () => {
  while (scheduledTasks.length > 0) {
    const task = scheduledTasks.pop();
    task.stop();
  }
  logger.info('Background cron jobs stopped');
};
