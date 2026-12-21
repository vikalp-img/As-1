import HTTP_STATUS from '../constants/httpStatus.js';
import * as adminService from '../services/admin.service.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getStats = asyncHandler(async (_req, res) => {
  const stats = await adminService.getDashboardStats();
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Admin dashboard stats fetched',
    data: stats
  });
});
