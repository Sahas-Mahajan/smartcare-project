const jwt = require('jsonwebtoken');
const asyncHandler = require('../utils/asyncHandler');
const { sendError } = require('../utils/apiResponse');
const User = require('../models/User');

/**
 * Middleware to protect routes and verify JWT Bearer tokens
 */
const protect = asyncHandler(async (req, res, next) => {
  let token = null;

  // Check for Bearer token in Authorization header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return sendError(res, {
      statusCode: 401,
      message: 'Access denied. No authorization token provided.',
    });
  }

  try {
    const secret = process.env.JWT_SECRET || 'smartcare_default_jwt_secret_key_2025';
    const decoded = jwt.verify(token, secret);

    // Fetch user from DB and attach to req.user (excluding password)
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return sendError(res, {
        statusCode: 401,
        message: 'The user belonging to this token no longer exists.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    let message = 'Invalid or expired token';
    if (error.name === 'TokenExpiredError') {
      message = 'Token has expired. Please log in again.';
    } else if (error.name === 'JsonWebTokenError') {
      message = 'Invalid token signature.';
    }

    return sendError(res, {
      statusCode: 401,
      message,
    });
  }
});

/**
 * Middleware to restrict access based on user roles
 * @param  {...String} roles Permitted roles (e.g. 'admin', 'caregiver')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return sendError(res, {
        statusCode: 403,
        message: `Forbidden. Role '${req.user ? req.user.role : 'guest'}' is not authorized to access this resource.`,
      });
    }
    next();
  };
};

module.exports = {
  protect,
  authorize,
};
