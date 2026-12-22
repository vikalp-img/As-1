import env from '../config/env.js';
import logger from '../config/logger.js';
import getStripeClient from '../config/stripe.js';
import HTTP_STATUS from '../constants/httpStatus.js';
import { ORDER_STATUS } from '../constants/orderStatus.js';
import { Order, StripeEvent } from '../models/index.js';
import ApiError from '../utils/ApiError.js';

export const createPaymentIntent = async ({ orderId, userId }) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Order not found');
  }

  if (String(order.user) !== String(userId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have access to this order');
  }

  if (order.status !== ORDER_STATUS.PENDING) {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      `Payment is not available for orders with status "${order.status}"`
    );
  }

  const stripe = getStripeClient();

  // Reuse an existing PaymentIntent when retrying payment for the same pending order
  if (order.paymentIntentId) {
    try {
      const existingIntent = await stripe.paymentIntents.retrieve(order.paymentIntentId);
      if (
        existingIntent &&
        ['requires_payment_method', 'requires_confirmation', 'requires_action'].includes(
          existingIntent.status
        )
      ) {
        return {
          clientSecret: existingIntent.client_secret,
          paymentIntentId: existingIntent.id,
          orderId: String(order._id),
          orderNumber: order.orderNumber,
          amount: order.total,
          currency: existingIntent.currency
        };
      }
    } catch (error) {
      logger.warn('Could not reuse existing PaymentIntent; creating a new one', {
        orderId: String(order._id),
        message: error.message
      });
    }
  }

  const paymentIntent = await stripe.paymentIntents.create(
    {
      amount: order.total,
      currency: env.STRIPE.currency,
      automatic_payment_methods: { enabled: true },
      metadata: {
        orderId: String(order._id),
        orderNumber: order.orderNumber,
        userId: String(userId)
      }
    },
    {
      idempotencyKey: `order-pi-${order._id}-${order.total}`
    }
  );

  order.paymentIntentId = paymentIntent.id;
  await order.save();

  return {
    clientSecret: paymentIntent.client_secret,
    paymentIntentId: paymentIntent.id,
    orderId: String(order._id),
    orderNumber: order.orderNumber,
    amount: order.total,
    currency: paymentIntent.currency
  };
};

/**
 * Verifies Stripe webhook signature on raw request body and processes the event idempotently.
 * Replaying the same event ID changes nothing twice.
 */
export const processWebhookEvent = async ({ rawBody, signature }) => {
  if (!signature) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Missing Stripe signature header');
  }

  const stripe = getStripeClient();
  let event;

  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE.webhookSecret);
  } catch (error) {
    logger.warn('Stripe webhook signature verification failed', { message: error.message });
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid Stripe webhook signature');
  }

  return handleVerifiedStripeEvent(event);
};

/**
 * Idempotent processor for an already signature-verified Stripe event object.
 * Separated so automated tests can verify replay idempotency cleanly.
 */
export const handleVerifiedStripeEvent = async (event) => {
  try {
    await StripeEvent.create({ eventId: event.id, type: event.type });
  } catch (error) {
    if (error?.code === 11000) {
      logger.info('Duplicate Stripe webhook event ignored', { eventId: event.id, type: event.type });
      return { duplicate: true, eventId: event.id };
    }
    throw error;
  }

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data?.object;
    const orderId = paymentIntent?.metadata?.orderId;

    if (orderId) {
      const updatedOrder = await Order.findOneAndUpdate(
        { _id: orderId, status: ORDER_STATUS.PENDING },
        {
          $set: {
            status: ORDER_STATUS.PAID,
            paidAt: new Date(),
            paymentIntentId: paymentIntent.id
          }
        },
        { new: true }
      );

      if (updatedOrder) {
        logger.info('Order marked paid via Stripe webhook', {
          orderId: String(updatedOrder._id),
          orderNumber: updatedOrder.orderNumber,
          eventId: event.id
        });
      } else {
        logger.info('Stripe payment_intent.succeeded ignored (order not pending)', {
          orderId,
          eventId: event.id
        });
      }
    }
  } else if (event.type === 'payment_intent.payment_failed') {
    const paymentIntent = event.data?.object;
    logger.warn('Stripe payment failed', {
      orderId: paymentIntent?.metadata?.orderId,
      eventId: event.id
    });
  }

  return { duplicate: false, eventId: event.id };
};

/**
 * Fallback verification directly against Stripe's API when the redirect completes
 * before (or without) the asynchronous webhook delivering payment_intent.succeeded.
 * Never trusts client payment status — always verifies amount, orderId metadata,
 * and PaymentIntent status with Stripe's secret key.
 */
export const verifyOrderPayment = async ({ orderId, userId }) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Order not found');
  }

  if (String(order.user) !== String(userId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have access to this order');
  }

  if (order.status !== ORDER_STATUS.PENDING) {
    return {
      order,
      verified: [ORDER_STATUS.PAID, ORDER_STATUS.SHIPPED, ORDER_STATUS.DELIVERED].includes(
        order.status
      )
    };
  }

  if (!order.paymentIntentId) {
    return { order, verified: false };
  }

  const stripe = getStripeClient();
  const paymentIntent = await stripe.paymentIntents.retrieve(order.paymentIntentId);

  const isValidOrderMatch =
    !paymentIntent.metadata?.orderId || paymentIntent.metadata.orderId === String(order._id);
  const isPaidAmount = (paymentIntent.amount_received || 0) >= order.total;

  if (paymentIntent.status === 'succeeded' && isValidOrderMatch && isPaidAmount) {
    const updatedOrder = await Order.findOneAndUpdate(
      { _id: order._id, status: ORDER_STATUS.PENDING },
      {
        $set: {
          status: ORDER_STATUS.PAID,
          paidAt: new Date(),
          paymentIntentId: paymentIntent.id
        }
      },
      { new: true }
    );

    if (updatedOrder) {
      logger.info('Order marked paid via server-side Stripe verification', {
        orderId: String(updatedOrder._id),
        orderNumber: updatedOrder.orderNumber,
        paymentIntentId: paymentIntent.id
      });
      return { order: updatedOrder, verified: true };
    }

    const latestOrder = await Order.findById(order._id);
    return {
      order: latestOrder,
      verified: [ORDER_STATUS.PAID, ORDER_STATUS.SHIPPED, ORDER_STATUS.DELIVERED].includes(
        latestOrder?.status
      )
    };
  }

  return { order, verified: false, stripeStatus: paymentIntent.status };
};
