import { Router } from 'express';
import * as orderController from '../controllers/order.controller.js';
import { protect } from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import {
  createOrderSchema,
  listOrdersQuerySchema,
  orderIdParamSchema
} from '../validators/order.validator.js';

const router = Router();

router.use(protect);

router.post('/', validate(createOrderSchema), orderController.createOrder);
router.get('/', validate(listOrdersQuerySchema), orderController.listMyOrders);
router.get('/:id', validate(orderIdParamSchema), orderController.getOrderDetail);
router.post('/:id/cancel', validate(orderIdParamSchema), orderController.cancelOrder);

export default router;
