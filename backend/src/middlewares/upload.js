import multer from 'multer';
import env from '../config/env.js';
import HTTP_STATUS from '../constants/httpStatus.js';
import ApiError from '../utils/ApiError.js';

const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_FILE_SIZE_BYTES,
    files: 4
  },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      return callback(
        new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          `Unsupported image type: ${file.mimetype}. Allowed: jpeg, png, webp`
        )
      );
    }
    return callback(null, true);
  }
});

export const productImagesUpload = imageUpload.array('images', 4);
