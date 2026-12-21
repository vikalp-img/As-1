import env from '../config/env.js';
import logger from '../config/logger.js';
import { ORDER_STATUS } from '../constants/orderStatus.js';
import { Order } from '../models/index.js';
import { cancelOrderWithStockRestore } from '../services/order.service.js';

/**
 * Cancels orders stuck in `pending` beyond ORDER_EXPIRY_MINUTES (default 30 min)
 * and restores their reserved stock atomically via MongoDB transactions.
 */
export const expirePendingOrders = async (expiryMinutes = env.ORDER_EXPIRY_MINUTES) => {
  const cutoff = new Date(Date.now() - expiryMinutes * 60 * 1000);
  const expiredOrders = await Order.find({
    status: ORDER_STATUS.PENDING,
    createdAt: { $lt: cutoff }
  })
    .select('_id orderNumber')
    .limit(100)
    .lean();

  let cancelledCount = 0;

  for (const order of expiredOrders) {
    try {
      await cancelOrderWithStockRestore({
        orderId: order._id,
        allowedStatuses: [ORDER_STATUS.PENDING]
      });
      cancelledCount += 1;
    } catch (error) {
      logger.warn('Skipping expired order cancellation (may have changed concurrently)', {
        orderId: String(order._id),
        message: error.message
      });
    }
  }

  if (cancelledCount > 0) {
    logger.info('Expired pending orders auto-cancelled and stock restored', {
      cancelledCount,
      expiryMinutes
    });
  }

  return cancelledCount;
};
