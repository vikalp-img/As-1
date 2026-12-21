import HTTP_STATUS from '../constants/httpStatus.js';
import * as cartService from '../services/cart.service.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getCart = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(req.user._id);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Cart fetched',
    data: cart
  });
});

export const addItem = asyncHandler(async (req, res) => {
  const cart = await cartService.addItem(req.user._id, req.body);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Item added to cart',
    data: cart
  });
});

export const updateItem = asyncHandler(async (req, res) => {
  const cart = await cartService.updateItemQuantity(
    req.user._id,
    req.params.productId,
    req.body.quantity
  );
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Cart updated',
    data: cart
  });
});

export const removeItem = asyncHandler(async (req, res) => {
  const cart = await cartService.removeItem(req.user._id, req.params.productId);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Item removed from cart',
    data: cart
  });
});

export const clearCart = asyncHandler(async (req, res) => {
  const cart = await cartService.clearCart(req.user._id);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Cart cleared',
    data: cart
  });
});

export const mergeCart = asyncHandler(async (req, res) => {
  const cart = await cartService.mergeGuestCart(req.user._id, req.body.items);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Cart merged',
    data: cart
  });
});
