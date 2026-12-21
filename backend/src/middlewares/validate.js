import HTTP_STATUS from '../constants/httpStatus.js';
import ApiError from '../utils/ApiError.js';

const validate = (schemas) => async (req, _res, next) => {
  try {
    if (schemas.body) {
      req.body = await schemas.body.parseAsync(req.body);
    }

    if (schemas.params) {
      req.params = await schemas.params.parseAsync(req.params);
    }

    if (schemas.query) {
      req.query = await schemas.query.parseAsync(req.query);
    }

    next();
  } catch (error) {
    if (error.issues) {
      const issues = error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message
      }));

      return next(new ApiError(HTTP_STATUS.BAD_REQUEST, 'Request validation failed', issues));
    }

    next(error);
  }
};

export default validate;
