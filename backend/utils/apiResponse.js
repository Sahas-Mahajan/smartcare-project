/**
 * Standardized API Response Helper
 */

/**
 * Send a success JSON response
 * @param {Object} res Express response object
 * @param {Number} statusCode HTTP status code (default: 200)
 * @param {String} message Optional informational message
 * @param {Object|Array} data The response payload data
 * @param {Object} meta Optional metadata (e.g., pagination info)
 */
const sendSuccess = (res, { statusCode = 200, message = null, data = null, meta = null }) => {
  const responsePayload = {
    success: true,
  };

  if (message) {
    responsePayload.message = message;
  }

  if (data !== null && data !== undefined) {
    responsePayload.data = data;
  }

  if (meta) {
    responsePayload.meta = meta;
  }

  return res.status(statusCode).json(responsePayload);
};

/**
 * Send an error JSON response
 * @param {Object} res Express response object
 * @param {Number} statusCode HTTP status code (default: 400)
 * @param {String} message Error description message
 * @param {Array|Object} errors Optional validation errors or details
 */
const sendError = (res, { statusCode = 400, message = 'An error occurred', errors = null }) => {
  const responsePayload = {
    success: false,
    message,
  };

  if (errors) {
    responsePayload.errors = errors;
  }

  return res.status(statusCode).json(responsePayload);
};

module.exports = {
  sendSuccess,
  sendError,
};
