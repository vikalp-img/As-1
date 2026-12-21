import cloudinary, { assertCloudinaryConfigured } from '../config/cloudinary.js';
import logger from '../config/logger.js';
import HTTP_STATUS from '../constants/httpStatus.js';
import ApiError from '../utils/ApiError.js';

export const uploadImageBuffer = (fileBuffer, { folder = 'graphketing-store/products', alt = '' } = {}) => {
  assertCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [
          { width: 1200, height: 1200, crop: 'limit', quality: 'auto' },
          { fetch_format: 'auto' }
        ]
      },
      (error, result) => {
        if (error) {
          return reject(
            new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to upload image to Cloudinary')
          );
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          alt
        });
      }
    );

    uploadStream.end(fileBuffer);
  });
};

export const uploadProductImages = async (files = [], alt = '') => {
  if (!files.length) return [];
  return Promise.all(files.map((file) => uploadImageBuffer(file.buffer, { alt })));
};

export const deleteCloudinaryImage = async (publicId) => {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    logger.warn('Failed to delete Cloudinary image', { publicId, message: error.message });
  }
};
