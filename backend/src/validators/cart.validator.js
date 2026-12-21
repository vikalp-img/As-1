import { z } from 'zod';
import { objectIdSchema } from './auth.validator.js';

export const addCartItemSchema = {
  body: z.object({
    productId: objectIdSchema,
    quantity: z.coerce.number().int('Quantity must be an integer').min(1).max(999).default(1)
  })
};

export const updateCartItemSchema = {
  params: z.object({
    productId: objectIdSchema
  }),
  body: z.object({
    quantity: z.coerce.number().int('Quantity must be an integer').min(0).max(999)
  })
};

export const removeCartItemSchema = {
  params: z.object({
    productId: objectIdSchema
  })
};

export const mergeCartSchema = {
  body: z.object({
    items: z
      .array(
        z.object({
          productId: objectIdSchema,
          quantity: z.coerce.number().int().min(1).max(999)
        })
      )
      .max(100)
  })
};
