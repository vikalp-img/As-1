import { z } from 'zod';
import { addressSchema, objectIdSchema } from './auth.validator.js';

export const updateProfileSchema = {
  body: z
    .object({
      name: z.string().trim().min(2).max(100).optional(),
      address: addressSchema.optional()
    })
    .refine((data) => data.name !== undefined || data.address !== undefined, {
      message: 'Provide at least one field to update'
    })
};

export const changePasswordSchema = {
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128)
  })
};

export const listUsersQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    search: z.string().trim().max(100).optional(),
    isActive: z.enum(['true', 'false']).optional()
  })
};

export const updateUserStatusSchema = {
  params: z.object({
    id: objectIdSchema
  }),
  body: z.object({
    isActive: z.boolean()
  })
};
