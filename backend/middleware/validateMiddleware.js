const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

const validateRequest = (req, _res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg,
    }));
    const summary = formatted.map((e) => e.message).join('. ');
    return next(new ApiError(400, summary || 'Validation failed', formatted));
  }
  next();
};

module.exports = validateRequest;
