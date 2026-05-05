'use strict';

const logger = require('../utils/logger');
const { serverError } = require('../utils/response');

const errorHandler = (err, req, res, next) => {
  logger.error('Unhandled error', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
  });

  // Axios / NIBSS API errors
  if (err.isAxiosError) {
    const status = err.response?.status || 503;
    const message = err.response?.data?.message || 'External service error';
    return res.status(status).json({ status: 'error', message, source: 'nibss_api' });
  }

  return serverError(res, err.message || 'Internal server error');
};

module.exports = errorHandler;
