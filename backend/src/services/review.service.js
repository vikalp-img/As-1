import mongoose from 'mongoose';
import HTTP_STATUS from '../constants/httpStatus.js';
import { ORDER_STATUS } from '../constants/orderStatus.js';
import { ROLES } from '../constants/roles.js';
import { Order, Product, Review } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export const recalculateProductRating = async (productId) => {
  const objectId = new mongoose.Types.ObjectId(productId);
  const [stats] = await Review.aggregate([
    { $match: { product: objectId } },
    {
      $group: {
        _id: '$product',
        avgRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 }
      }
    }
  ]);

  const avgRating = stats ? Math.round(stats.avgRating * 100) / 100 : 0;
  const reviewCount = stats ? stats.reviewCount : 0;

  await Product.updateOne({ _id: objectId }, { $set: { avgRating, reviewCount } });
  return { avgRating, reviewCount };
};

export const listProductReviews = async (productId, query = {}) => {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 10, maxLimit: 50 });
  const objectId = new mongoose.Types.ObjectId(productId);

  const [items, total, distributionRaw] = await Promise.all([
    Review.find({ product: objectId })
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments({ product: objectId }),
    Review.aggregate([
      { $match: { product: objectId } },
      { $group: { _id: '$rating', count: { $sum: 1 } } }
    ])
  ]);

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const row of distributionRaw) {
    if (distribution[row._id] !== undefined) {
      distribution[row._id] = row.count;
    }
  }

  return {
    items,
    distribution,
    meta: buildPaginationMeta({ page, limit, total })
  };
};

export const listUserReviews = async (userId) => {
  return Review.find({ user: userId }).sort({ updatedAt: -1 }).lean();
};

export const adminListReviews = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
  const filter = {};

  if (query.rating) {
    filter.rating = Number(query.rating);
  }

  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.comment = { $regex: escaped, $options: 'i' };
  }

  const [items, total] = await Promise.all([
    Review.find(filter)
      .populate('user', 'name email isActive')
      .populate('product', 'name slug sku images avgRating reviewCount')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments(filter)
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total })
  };
};

export const createReview = async ({ userId, productId, rating, comment }) => {
  const product = await Product.findOne({ _id: productId, isDeleted: false }).select('_id').lean();
  if (!product) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Product not found');
  }

  const hasDeliveredOrder = await Order.exists({
    user: userId,
    status: ORDER_STATUS.DELIVERED,
    'items.product': productId
  });

  if (!hasDeliveredOrder) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'Only customers with a delivered order containing this product can leave a review'
    );
  }

  const existing = await Review.findOne({ user: userId, product: productId }).select('_id').lean();
  if (existing) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'You have already reviewed this product');
  }

  const review = await Review.create({
    user: userId,
    product: productId,
    rating,
    comment
  });

  await recalculateProductRating(productId);
  return Review.findById(review._id).populate('user', 'name').lean();
};

export const updateReview = async ({ reviewId, userId, rating, comment }) => {
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Review not found');
  }

  if (String(review.user) !== String(userId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You can only edit your own review');
  }

  if (rating !== undefined) review.rating = rating;
  if (comment !== undefined) review.comment = comment;
  await review.save();

  await recalculateProductRating(review.product);
  return Review.findById(review._id).populate('user', 'name').lean();
};

export const deleteReview = async ({ reviewId, user }) => {
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Review not found');
  }

  if (user.role !== ROLES.ADMIN && String(review.user) !== String(user._id)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You can only delete your own review');
  }

  const productId = review.product;
  await review.deleteOne();
  await recalculateProductRating(productId);
};
