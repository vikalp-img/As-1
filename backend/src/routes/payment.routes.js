import { Router } from 'express';
import * as paymentController from '../controllers/payment.controller.js';
import { protect } from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import { createPaymentIntentSchema } from '../validators/payment.validator.js';

const router = Router();

router.post(
  '/create-intent',
  protect,
  validate(createPaymentIntentSchema),
  paymentController.createPaymentIntent
);

router.post(
  '/verify',
  protect,
  validate(createPaymentIntentSchema),
  paymentController.verifyPayment
);

export default router;
