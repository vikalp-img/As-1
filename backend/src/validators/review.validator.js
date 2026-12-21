import { z } from 'zod';
import { objectIdSchema } from './auth.validator.js';

export const createReviewSchema = {
  body: z.object({
    productId: objectIdSchema,
    rating: z.coerce.number().int('Rating must be an integer').min(1).max(5),
    comment: z.string().trim().min(3, 'Comment must be at least 3 characters').max(1000)
  })
};

export const updateReviewSchema = {
  params: z.object({
    id: objectIdSchema
  }),
  body: z
    .object({
      rating: z.coerce.number().int('Rating must be an integer').min(1).max(5).optional(),
      comment: z.string().trim().min(3).max(1000).optional()
    })
    .refine((data) => data.rating !== undefined || data.comment !== undefined, {
      message: 'Provide rating or comment to update'
    })
};

export const reviewIdParamSchema = {
  params: z.object({
    id: objectIdSchema
  })
};

export const listProductReviewsSchema = {
  params: z.object({
    productId: objectIdSchema
  }),
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(50).optional()
  })
};

export const adminListReviewsQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    rating: z.coerce.number().int().min(1).max(5).optional(),
    search: z.string().trim().max(120).optional()
  })
};
