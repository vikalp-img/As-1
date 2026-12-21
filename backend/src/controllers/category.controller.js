import HTTP_STATUS from '../constants/httpStatus.js';
import * as categoryService from '../services/category.service.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const listCategories = asyncHandler(async (_req, res) => {
  const categories = await categoryService.listCategories();
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Categories fetched',
    data: categories
  });
});

export const adminCreateCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.createCategory(req.body);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Category created',
    data: category
  });
});

export const adminDeleteCategory = asyncHandler(async (req, res) => {
  await categoryService.deleteCategory(req.params.id);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Category deleted'
  });
});
