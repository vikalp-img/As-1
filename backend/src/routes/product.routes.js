import { Router } from 'express';
import * as productController from '../controllers/product.controller.js';
import validate from '../middlewares/validate.js';
import {
  listProductsQuerySchema,
  productIdentifierParamSchema
} from '../validators/product.validator.js';

const router = Router();

router.get('/', validate(listProductsQuerySchema), productController.listProducts);
router.get('/:slugOrId', validate(productIdentifierParamSchema), productController.getProductDetail);

export default router;
