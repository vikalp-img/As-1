import { z } from 'zod';
import { objectIdSchema } from './auth.validator.js';

export const createCategorySchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Category name must be at least 2 characters').max(80)
  })
};

export const categoryIdParamSchema = {
  params: z.object({
    id: objectIdSchema
  })
};

const imageUrlSchema = z.object({
  url: z.string().trim().url('Image URL must be valid'),
  publicId: z.string().trim().nullable().optional(),
  alt: z.string().trim().max(160).optional()
});

export const listProductsQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    search: z.string().trim().max(120).optional(),
    category: z.string().trim().max(80).optional(),
    minPrice: z.coerce.number().int().min(0).optional(),
    maxPrice: z.coerce.number().int().min(0).optional(),
    minRating: z.coerce.number().min(0).max(5).optional(),
    inStock: z.enum(['true', 'false']).optional(),
    sort: z.enum(['newest', 'price_asc', 'price_desc', 'rating']).default('newest'),
    includeDeleted: z.enum(['true', 'false']).optional(),
    lowStock: z.enum(['true', 'false']).optional()
  })
};

export const createProductSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(160),
    slug: z.string().trim().min(2).max(180).optional(),
    description: z.string().trim().min(10).max(4000),
    price: z.coerce.number().int('Price must be integer cents').min(0),
    category: objectIdSchema,
    sku: z.string().trim().min(2).max(40),
    stock: z.coerce.number().int('Stock must be an integer').min(0),
    images: z.array(imageUrlSchema).max(4, 'Maximum 4 images allowed').optional()
  })
};

export const updateProductSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    name: z.string().trim().min(2).max(160).optional(),
    slug: z.string().trim().min(2).max(180).optional(),
    description: z.string().trim().min(10).max(4000).optional(),
    price: z.coerce.number().int('Price must be integer cents').min(0).optional(),
    category: objectIdSchema.optional(),
    sku: z.string().trim().min(2).max(40).optional(),
    stock: z.coerce.number().int('Stock must be an integer').min(0).optional(),
    images: z.array(imageUrlSchema).max(4, 'Maximum 4 images allowed').optional(),
    keepImageUrls: z.array(z.string().trim().url()).max(4).optional()
  })
};

export const restockProductSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    stock: z.coerce.number().int('Stock must be a non-negative integer').min(0)
  })
};

export const productIdParamSchema = {
  params: z.object({ id: objectIdSchema })
};

export const productIdentifierParamSchema = {
  params: z.object({
    slugOrId: z.string().trim().min(1).max(200)
  })
};
