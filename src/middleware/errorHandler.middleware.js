const { errorResponse } = require('../utils/responseFormatter');

/**
 * Global Express Error Handling Middleware
 */
function errorHandler(err, req, res, next) {
  console.error('💥 Unhandled Error:', err);

  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return errorResponse(res, 'File size exceeds maximum allowed limit of 10MB.', 400);
    }
    return errorResponse(res, `File upload error: ${err.message}`, 400);
  }

  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal Server Error';

  return errorResponse(res, message, statusCode, process.env.NODE_ENV === 'development' ? err.stack : null);
}

module.exports = errorHandler;
