/**
 * Async handler utility to wrap asynchronous express route handlers
 * and catch any unhandled errors, passing them to next()
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
