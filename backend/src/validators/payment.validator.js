import { z } from 'zod';
import { objectIdSchema } from './auth.validator.js';

export const createPaymentIntentSchema = {
  body: z.object({
    orderId: objectIdSchema
  })
};
