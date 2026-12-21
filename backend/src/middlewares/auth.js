import HTTP_STATUS from '../constants/httpStatus.js';
import { User } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/tokens.js';

export const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (!token) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Access token is required');
  }

  const decoded = verifyAccessToken(token);

  if (decoded.type !== 'access') {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid access token');
  }

  const user = await User.findById(decoded.sub);

  if (!user) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User not found for this token');
  }

  if (!user.isActive) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Your account has been deactivated');
  }

  if (user.passwordChangedAt && decoded.iat * 1000 < user.passwordChangedAt.getTime() - 1000) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Password changed recently. Please login again');
  }

  req.user = user;
  req.auth = decoded;
  next();
});

export const restrictTo =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have permission to perform this action')
      );
    }

    next();
  };
