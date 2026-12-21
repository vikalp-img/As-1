import { v2 as cloudinary } from 'cloudinary';
import env from './env.js';
import HTTP_STATUS from '../constants/httpStatus.js';
import ApiError from '../utils/ApiError.js';

cloudinary.config({
  cloud_name: env.CLOUDINARY.cloudName,
  api_key: env.CLOUDINARY.apiKey,
  api_secret: env.CLOUDINARY.apiSecret,
  secure: true
});

export const isCloudinaryConfigured = () => {
  const { cloudName, apiKey, apiSecret } = env.CLOUDINARY;
  return (
    cloudName &&
    apiKey &&
    apiSecret &&
    !cloudName.startsWith('replace_') &&
    !apiKey.startsWith('replace_') &&
    !apiSecret.startsWith('replace_') &&
    !cloudName.startsWith('your-')
  );
};

export const assertCloudinaryConfigured = () => {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      'Cloudinary credentials are not configured. Set CLOUDINARY_* values in .env'
    );
  }
};

export default cloudinary;
