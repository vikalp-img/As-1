import HTTP_STATUS from '../constants/httpStatus.js';
import * as reviewService from '../services/review.service.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const adminListReviews = asyncHandler(async (req, res) => {
  const { items, meta } = await reviewService.adminListReviews(req.query);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Reviews fetched',
    data: items,
    meta
  });
});

export const listMyReviews = asyncHandler(async (req, res) => {
  const items = await reviewService.listUserReviews(req.user._id);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Your reviews fetched',
    data: items
  });
});

export const listProductReviews = asyncHandler(async (req, res) => {
  const { items, distribution, meta } = await reviewService.listProductReviews(
    req.params.productId,
    req.query
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Reviews fetched',
    data: { items, distribution },
    meta
  });
});

export const createReview = asyncHandler(async (req, res) => {
  const review = await reviewService.createReview({
    userId: req.user._id,
    productId: req.body.productId,
    rating: req.body.rating,
    comment: req.body.comment
  });

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Review submitted',
    data: review
  });
});

export const updateReview = asyncHandler(async (req, res) => {
  const review = await reviewService.updateReview({
    reviewId: req.params.id,
    userId: req.user._id,
    rating: req.body.rating,
    comment: req.body.comment
  });

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Review updated',
    data: review
  });
});

export const deleteReview = asyncHandler(async (req, res) => {
  await reviewService.deleteReview({
    reviewId: req.params.id,
    user: req.user
  });

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Review deleted'
  });
});
