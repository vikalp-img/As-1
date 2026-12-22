import HTTP_STATUS from '../constants/httpStatus.js';
import * as paymentService from '../services/payment.service.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const createPaymentIntent = asyncHandler(async (req, res) => {
  const result = await paymentService.createPaymentIntent({
    orderId: req.body.orderId,
    userId: req.user._id
  });

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Payment intent created',
    data: result
  });
});

export const handleWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['stripe-signature'];
  const outcome = await paymentService.processWebhookEvent({
    rawBody: req.body,
    signature
  });

  return res.status(HTTP_STATUS.OK).json({ received: true, ...outcome });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const result = await paymentService.verifyOrderPayment({
    orderId: req.body.orderId,
    userId: req.user._id
  });

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: result.verified ? 'Payment verified' : 'Payment is still pending',
    data: result
  });
});
