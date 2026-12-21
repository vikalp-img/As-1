import { Router } from 'express';
import * as cartController from '../controllers/cart.controller.js';
import { protect } from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import {
  addCartItemSchema,
  mergeCartSchema,
  removeCartItemSchema,
  updateCartItemSchema
} from '../validators/cart.validator.js';

const router = Router();

router.use(protect);

router.get('/', cartController.getCart);
router.post('/items', validate(addCartItemSchema), cartController.addItem);
router.patch('/items/:productId', validate(updateCartItemSchema), cartController.updateItem);
router.delete('/items/:productId', validate(removeCartItemSchema), cartController.removeItem);
router.post('/merge', validate(mergeCartSchema), cartController.mergeCart);
router.delete('/', cartController.clearCart);

export default router;
