import Stripe from 'stripe';
import env from './env.js';
import HTTP_STATUS from '../constants/httpStatus.js';
import ApiError from '../utils/ApiError.js';

export const isStripeConfigured = () =>
  Boolean(
    env.STRIPE.secretKey &&
      !env.STRIPE.secretKey.includes('replace_with') &&
      env.STRIPE.secretKey.startsWith('sk_')
  );

let stripeClient = null;

export const getStripeClient = () => {
  if (!isStripeConfigured()) {
    throw new ApiError(
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      'Stripe test key is not configured. Set STRIPE_SECRET_KEY in .env'
    );
  }

  if (!stripeClient) {
    stripeClient = new Stripe(env.STRIPE.secretKey);
  }

  return stripeClient;
};

export default getStripeClient;
