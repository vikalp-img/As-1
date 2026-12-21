import HTTP_STATUS from '../constants/httpStatus.js';

export const sendSuccess = (
  res,
  { statusCode = HTTP_STATUS.OK, message = 'Success', data, meta }
) => {
  const payload = {
    success: true,
    message
  };

  if (data !== undefined) {
    payload.data = data;
  }

  if (meta) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
};
