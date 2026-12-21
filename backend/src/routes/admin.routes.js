import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { ROLES } from '../constants/roles.js';
import { protect, restrictTo } from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import { listUsersQuerySchema, updateUserStatusSchema } from '../validators/user.validator.js';

const router = Router();

router.use(protect, restrictTo(ROLES.ADMIN));

router.get('/users', validate(listUsersQuerySchema), userController.adminListUsers);
router.patch(
  '/users/:id/status',
  validate(updateUserStatusSchema),
  userController.adminUpdateUserStatus
);

export default router;
