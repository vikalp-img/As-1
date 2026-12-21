import { Router } from 'express';
import * as adminController from '../controllers/admin.controller.js';
import * as categoryController from '../controllers/category.controller.js';
import * as orderController from '../controllers/order.controller.js';
import * as productController from '../controllers/product.controller.js';
import * as reviewController from '../controllers/review.controller.js';
import * as userController from '../controllers/user.controller.js';
import { ROLES } from '../constants/roles.js';
import { protect, restrictTo } from '../middlewares/auth.js';
import { productImagesUpload } from '../middlewares/upload.js';
import validate from '../middlewares/validate.js';
import { listOrdersQuerySchema, updateOrderStatusSchema } from '../validators/order.validator.js';
import { adminListReviewsQuerySchema } from '../validators/review.validator.js';
import {
  categoryIdParamSchema,
  createCategorySchema,
  createProductSchema,
  listProductsQuerySchema,
  productIdParamSchema,
  restockProductSchema,
  updateProductSchema
} from '../validators/product.validator.js';
import { listUsersQuerySchema, updateUserStatusSchema } from '../validators/user.validator.js';

const router = Router();

router.use(protect, restrictTo(ROLES.ADMIN));

// Stats
router.get('/stats', adminController.getStats);

// Users
router.get('/users', validate(listUsersQuerySchema), userController.adminListUsers);
router.patch(
  '/users/:id/status',
  validate(updateUserStatusSchema),
  userController.adminUpdateUserStatus
);

// Categories
router.post('/categories', validate(createCategorySchema), categoryController.adminCreateCategory);
router.delete(
  '/categories/:id',
  validate(categoryIdParamSchema),
  categoryController.adminDeleteCategory
);

// Products
router.get('/products', validate(listProductsQuerySchema), productController.adminListProducts);
router.post(
  '/products',
  productImagesUpload,
  validate(createProductSchema),
  productController.adminCreateProduct
);
router.patch(
  '/products/:id',
  productImagesUpload,
  validate(updateProductSchema),
  productController.adminUpdateProduct
);
router.patch(
  '/products/:id/stock',
  validate(restockProductSchema),
  productController.adminRestockProduct
);
router.delete(
  '/products/:id',
  validate(productIdParamSchema),
  productController.adminDeleteProduct
);

// Orders
router.get('/orders', validate(listOrdersQuerySchema), orderController.adminListOrders);
router.patch(
  '/orders/:id/status',
  validate(updateOrderStatusSchema),
  orderController.adminUpdateOrderStatus
);

// Reviews
router.get('/reviews', validate(adminListReviewsQuerySchema), reviewController.adminListReviews);

export default router;
