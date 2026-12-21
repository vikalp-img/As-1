import HTTP_STATUS from '../constants/httpStatus.js';
import * as orderService from '../services/order.service.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const createOrder = asyncHandler(async (req, res) => {
  const order = await orderService.createOrderFromCart({
    userId: req.user._id,
    shippingAddress: req.body.shippingAddress
  });

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Order placed successfully',
    data: order
  });
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const { items, meta } = await orderService.listUserOrders(req.user._id, req.query);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Orders fetched',
    data: items,
    meta
  });
});

export const getOrderDetail = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderById({
    orderId: req.params.id,
    user: req.user
  });
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Order fetched',
    data: order
  });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await orderService.cancelOrderWithStockRestore({
    orderId: req.params.id,
    actorUser: req.user
  });
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Order cancelled and stock restored',
    data: order
  });
});

export const adminListOrders = asyncHandler(async (req, res) => {
  const { items, meta } = await orderService.adminListOrders(req.query);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Orders fetched',
    data: items,
    meta
  });
});

export const adminUpdateOrderStatus = asyncHandler(async (req, res) => {
  const order = await orderService.adminUpdateOrderStatus({
    orderId: req.params.id,
    nextStatus: req.body.status
  });
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: `Order marked as ${req.body.status}`,
    data: order
  });
});
