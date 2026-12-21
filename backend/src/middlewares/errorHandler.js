import multer from 'multer';
import HTTP_STATUS from '../constants/httpStatus.js';
import logger from '../config/logger.js';
import ApiError from '../utils/ApiError.js';

const errorHandler = (error, req, res, _next) => {
  let normalizedError = error;

  if (!(normalizedError instanceof ApiError)) {
    if (normalizedError?.name === 'CastError') {
      normalizedError = new ApiError(HTTP_STATUS.BAD_REQUEST, `Invalid ${normalizedError.path}`);
    } else if (normalizedError?.code === 11000) {
      const fields = Object.keys(normalizedError.keyValue || {});
      normalizedError = new ApiError(
        HTTP_STATUS.CONFLICT,
        `Duplicate value for: ${fields.join(', ') || 'unique field'}`
      );
    } else if (normalizedError?.name === 'ValidationError') {
      normalizedError = new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Database validation failed',
        Object.values(normalizedError.errors || {}).map((entry) => ({
          field: entry.path,
          message: entry.message
        }))
      );
    } else if (normalizedError?.name === 'JsonWebTokenError') {
      normalizedError = new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid token');
    } else if (normalizedError?.name === 'TokenExpiredError') {
      normalizedError = new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Token expired');
    } else if (normalizedError instanceof multer.MulterError) {
      normalizedError = new ApiError(HTTP_STATUS.BAD_REQUEST, normalizedError.message);
    } else if (normalizedError?.type === 'entity.parse.failed') {
      normalizedError = new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid JSON payload');
    } else if (normalizedError?.message?.startsWith('CORS origin not allowed')) {
      normalizedError = new ApiError(HTTP_STATUS.FORBIDDEN, normalizedError.message);
    } else {
      normalizedError = new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Something went wrong');
    }
  }

  logger.error(normalizedError.message, {
    requestId: req.id,
    method: req.method,
    path: req.originalUrl,
    statusCode: normalizedError.statusCode,
    ...(normalizedError.statusCode >= 500 ? { stack: error.stack } : {})
  });

  const payload = {
    success: false,
    message: normalizedError.message
  };

  if (normalizedError.errors?.length) {
    payload.errors = normalizedError.errors;
  }

  res.status(normalizedError.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR).json(payload);
};

export default errorHandler;
