import HTTP_STATUS from '../constants/httpStatus.js';
import User from '../modules/user/user.model.js';
import { ACCOUNT_STATUS } from '../constants/roles.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/tokens.js';

export const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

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

  if (user.status !== ACCOUNT_STATUS.ACTIVE) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Your account is not active');
  }

  if (user.passwordChangedAt && decoded.iat * 1000 < user.passwordChangedAt.getTime()) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Please login again');
  }

  req.user = user;
  req.auth = decoded;
  next();
});

export const restrictTo =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(HTTP_STATUS.FORBIDDEN, 'You are not allowed to access this'));
    }

    next();
  };
