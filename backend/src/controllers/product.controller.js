import HTTP_STATUS from '../constants/httpStatus.js';
import * as productService from '../services/product.service.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const listProducts = asyncHandler(async (req, res) => {
  const { items, meta } = await productService.listProducts(req.query, { isAdmin: false });
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Products fetched',
    data: items,
    meta
  });
});

export const getProductDetail = asyncHandler(async (req, res) => {
  const detail = await productService.getProductDetail(req.params.slugOrId);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Product fetched',
    data: detail
  });
});

export const adminListProducts = asyncHandler(async (req, res) => {
  const { items, meta } = await productService.listProducts(req.query, { isAdmin: true });
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Admin products fetched',
    data: items,
    meta
  });
});

export const adminCreateProduct = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(req.body, req.files || []);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Product created',
    data: product
  });
});

export const adminUpdateProduct = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(req.params.id, req.body, req.files || []);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Product updated',
    data: product
  });
});

export const adminDeleteProduct = asyncHandler(async (req, res) => {
  await productService.softDeleteProduct(req.params.id);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Product soft-deleted'
  });
});

export const adminRestockProduct = asyncHandler(async (req, res) => {
  const product = await productService.restockProduct(req.params.id, req.body.stock);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Stock updated',
    data: product
  });
});
