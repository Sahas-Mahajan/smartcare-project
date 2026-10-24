const jwt = require('jsonwebtoken');

/**
 * Generate a signed JWT token for a user
 * @param {Object} user Object containing user details
 * @returns {String} Signed JWT token
 */
const generateToken = (user) => {
  const payload = {
    id: user._id || user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  };

  const secret = process.env.JWT_SECRET || 'smartcare_default_jwt_secret_key_2025';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  return jwt.sign(payload, secret, {
    expiresIn,
  });
};

module.exports = generateToken;
