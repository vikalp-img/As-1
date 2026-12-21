import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { isTransactionNotSupportedError, supportsTransactions } from '../config/db.js';
import logger from '../config/logger.js';
import HTTP_STATUS from '../constants/httpStatus.js';
import {
  ADMIN_ORDER_TRANSITIONS,
  CANCELLABLE_ORDER_STATUSES,
  ORDER_STATUS
} from '../constants/orderStatus.js';
import { ROLES } from '../constants/roles.js';
import { Cart, Order, Product, User } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { calculateOrderTotals } from '../utils/money.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

const generateOrderNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `GK-${datePart}-${randomPart}`;
};

const sessionOpts = (session) => (session ? { session } : {});

const executeCreateOrder = async ({ userId, shippingAddress, session = null }) => {
  const cartQuery = Cart.findOne({ user: userId });
  const cart = session ? await cartQuery.session(session) : await cartQuery;
  if (!cart || cart.items.length === 0) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Your cart is empty');
  }

  const orderItems = [];
  const decremented = [];

  // Sort by product ID to keep lock acquisition order deterministic and minimize conflicts
  const sortedItems = [...cart.items].sort((a, b) =>
    String(a.product).localeCompare(String(b.product))
  );

  try {
    for (const cartItem of sortedItems) {
      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: cartItem.product,
          isDeleted: false,
          stock: { $gte: cartItem.quantity }
        },
        { $inc: { stock: -cartItem.quantity } },
        { new: true, ...sessionOpts(session) }
      );

      if (!updatedProduct) {
        const existsQuery = Product.findById(cartItem.product).select('name stock isDeleted');
        const exists = session
          ? await existsQuery.session(session).lean()
          : await existsQuery.lean();

        if (!exists || exists.isDeleted) {
          throw new ApiError(
            HTTP_STATUS.CONFLICT,
            `${exists?.name || 'A product in your cart'} is no longer available`
          );
        }

        throw new ApiError(
          HTTP_STATUS.CONFLICT,
          `Insufficient stock for ${exists.name}. Only ${exists.stock} left.`
        );
      }

      decremented.push({ productId: updatedProduct._id, quantity: cartItem.quantity });
      orderItems.push({
        product: updatedProduct._id,
        name: updatedProduct.name,
        price: updatedProduct.price,
        quantity: cartItem.quantity,
        image: updatedProduct.images?.[0]?.url || ''
      });
    }

    const { subtotal, shipping, total } = calculateOrderTotals(orderItems);

    const [order] = await Order.create(
      [
        {
          orderNumber: generateOrderNumber(),
          user: userId,
          items: orderItems,
          shippingAddress,
          subtotal,
          shipping,
          total,
          status: ORDER_STATUS.PENDING
        }
      ],
      sessionOpts(session)
    );

    cart.items = [];
    await cart.save(sessionOpts(session));

    // Persist shipping address & phone to the user profile so it pre-fills next checkout & Profile page
    await User.updateOne(
      { _id: userId },
      { $set: { address: shippingAddress } },
      sessionOpts(session)
    );

    return order;
  } catch (error) {
    // Compensating rollback when running on standalone MongoDB without multi-doc transactions
    if (!session && decremented.length > 0) {
      for (const item of decremented) {
        try {
          await Product.updateOne({ _id: item.productId }, { $inc: { stock: item.quantity } });
        } catch (rollbackErr) {
          logger.error('Stock rollback failed during standalone order error', {
            productId: String(item.productId),
            message: rollbackErr.message
          });
        }
      }
    }
    throw error;
  }
};

/**
 * Places an order from the authenticated user's server cart.
 * - On replica sets / Atlas: runs inside a full MongoDB transaction.
 * - On standalone localhost MongoDB: falls back to atomic conditional stock decrements
 *   with compensating rollback so local dev works while keeping last-unit races safe.
 */
export const createOrderFromCart = async ({ userId, shippingAddress }) => {
  const useTx = await supportsTransactions();

  if (useTx) {
    const session = await mongoose.startSession();
    let createdOrder = null;

    try {
      await session.withTransaction(async () => {
        createdOrder = await executeCreateOrder({ userId, shippingAddress, session });
      });
      return createdOrder.toJSON();
    } catch (error) {
      if (!isTransactionNotSupportedError(error)) {
        throw error;
      }
      logger.warn('Falling back to atomic non-transaction order creation (standalone MongoDB)');
    } finally {
      await session.endSession();
    }
  }

  const createdOrder = await executeCreateOrder({ userId, shippingAddress, session: null });
  return createdOrder.toJSON();
};

export const listUserOrders = async (userId, query) => {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 10 });
  const filter = { user: userId };

  if (query.status) {
    filter.status = query.status;
  }

  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments(filter)
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total })
  };
};

export const getOrderById = async ({ orderId, user }) => {
  const order = await Order.findById(orderId).populate('user', 'name email').lean();
  if (!order) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Order not found');
  }

  const ownerId = order.user?._id || order.user;
  if (user.role !== ROLES.ADMIN && String(ownerId) !== String(user._id)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have access to this order');
  }

  return order;
};

const executeCancelOrder = async ({ orderId, actorUser, allowedStatuses, session = null }) => {
  const existingQuery = Order.findById(orderId);
  const existing = session ? await existingQuery.session(session) : await existingQuery;
  if (!existing) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Order not found');
  }

  if (
    actorUser &&
    actorUser.role !== ROLES.ADMIN &&
    String(existing.user) !== String(actorUser._id)
  ) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have access to this order');
  }

  const updated = await Order.findOneAndUpdate(
    {
      _id: orderId,
      status: { $in: allowedStatuses }
    },
    {
      $set: {
        status: ORDER_STATUS.CANCELLED,
        cancelledAt: new Date()
      }
    },
    { new: true, ...sessionOpts(session) }
  );

  if (!updated) {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      `Order cannot be cancelled while status is "${existing.status}"`
    );
  }

  for (const item of updated.items) {
    await Product.updateOne(
      { _id: item.product },
      { $inc: { stock: item.quantity } },
      sessionOpts(session)
    );
  }

  return updated;
};

/**
 * Atomically transitions a cancellable order to `cancelled` and restores stock.
 * Uses a MongoDB transaction on replica sets, or atomic status flip + stock restore
 * on standalone localhost MongoDB.
 */
export const cancelOrderWithStockRestore = async ({
  orderId,
  actorUser = null,
  allowedStatuses = CANCELLABLE_ORDER_STATUSES
}) => {
  const useTx = await supportsTransactions();

  if (useTx) {
    const session = await mongoose.startSession();
    let cancelledOrder = null;

    try {
      await session.withTransaction(async () => {
        cancelledOrder = await executeCancelOrder({
          orderId,
          actorUser,
          allowedStatuses,
          session
        });
      });
      return cancelledOrder.toJSON();
    } catch (error) {
      if (!isTransactionNotSupportedError(error)) {
        throw error;
      }
      logger.warn('Falling back to atomic non-transaction cancel restore (standalone MongoDB)');
    } finally {
      await session.endSession();
    }
  }

  const cancelledOrder = await executeCancelOrder({
    orderId,
    actorUser,
    allowedStatuses,
    session: null
  });
  return cancelledOrder.toJSON();
};

export const adminListOrders = async (query) => {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20 });
  const filter = {};

  if (query.status) {
    filter.status = query.status;
  }

  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.orderNumber = { $regex: escaped, $options: 'i' };
  }

  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) {
      const fromDate = new Date(query.from);
      if (!Number.isNaN(fromDate.getTime())) filter.createdAt.$gte = fromDate;
    }
    if (query.to) {
      const toDate = new Date(query.to);
      if (!Number.isNaN(toDate.getTime())) {
        toDate.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = toDate;
      }
    }
    if (Object.keys(filter.createdAt).length === 0) {
      delete filter.createdAt;
    }
  }

  const [items, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter)
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total })
  };
};

export const adminUpdateOrderStatus = async ({ orderId, nextStatus }) => {
  if (nextStatus === ORDER_STATUS.CANCELLED) {
    return cancelOrderWithStockRestore({
      orderId,
      allowedStatuses: CANCELLABLE_ORDER_STATUSES
    });
  }

  const existing = await Order.findById(orderId);
  if (!existing) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Order not found');
  }

  const allowedNext = ADMIN_ORDER_TRANSITIONS[existing.status] || [];
  if (!allowedNext.includes(nextStatus)) {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      `Invalid status transition from "${existing.status}" to "${nextStatus}"`
    );
  }

  const timestampField =
    nextStatus === ORDER_STATUS.SHIPPED ? { shippedAt: new Date() } : { deliveredAt: new Date() };

  const updated = await Order.findOneAndUpdate(
    { _id: orderId, status: existing.status },
    { $set: { status: nextStatus, ...timestampField } },
    { new: true }
  )
    .populate('user', 'name email')
    .lean();

  if (!updated) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'Order status changed concurrently; please retry');
  }

  return updated;
};
