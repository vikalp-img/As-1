import { z } from 'zod';
import { ORDER_STATUS_VALUES } from '../constants/orderStatus.js';
import { objectIdSchema } from './auth.validator.js';

export const requiredShippingAddressSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  phone: z.string().trim().min(5, 'Phone number is required').max(30),
  line1: z.string().trim().min(3, 'Street address is required').max(200),
  line2: z.string().trim().max(200).optional().default(''),
  city: z.string().trim().min(2, 'City is required').max(100),
  state: z.string().trim().min(2, 'State is required').max(100),
  postalCode: z.string().trim().min(3, 'Postal code is required').max(20),
  country: z.string().trim().min(2, 'Country is required').max(100)
});

export const createOrderSchema = {
  body: z.object({
    shippingAddress: requiredShippingAddressSchema
  })
};

export const orderIdParamSchema = {
  params: z.object({
    id: objectIdSchema
  })
};

export const listOrdersQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    status: z.enum(ORDER_STATUS_VALUES).optional(),
    from: z.string().trim().optional(),
    to: z.string().trim().optional(),
    search: z.string().trim().max(60).optional()
  })
};

export const updateOrderStatusSchema = {
  params: z.object({
    id: objectIdSchema
  }),
  body: z.object({
    status: z.enum(['shipped', 'delivered', 'cancelled'])
  })
};
