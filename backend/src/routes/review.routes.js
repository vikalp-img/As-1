import { Router } from 'express';
import * as reviewController from '../controllers/review.controller.js';
import { protect } from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import {
  createReviewSchema,
  listProductReviewsSchema,
  reviewIdParamSchema,
  updateReviewSchema
} from '../validators/review.validator.js';

const router = Router();

router.get('/me', protect, reviewController.listMyReviews);
router.get(
  '/product/:productId',
  validate(listProductReviewsSchema),
  reviewController.listProductReviews
);
router.post('/', protect, validate(createReviewSchema), reviewController.createReview);
router.patch('/:id', protect, validate(updateReviewSchema), reviewController.updateReview);
router.delete('/:id', protect, validate(reviewIdParamSchema), reviewController.deleteReview);

export default router;
