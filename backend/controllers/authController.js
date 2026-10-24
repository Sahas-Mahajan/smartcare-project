const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const generateToken = require('../utils/generateToken');
const User = require('../models/User');
const EmailVerification = require('../models/EmailVerification');
const PasswordReset = require('../models/PasswordReset');
const emailService = require('../services/emailService');

/**
 * Helper to normalize role strings. All user accounts in SmartCare are Caregivers.
 * @param {String} roleStr
 * @returns {String}
 */
const normalizeRole = () => 'caregiver';

/**
 * @desc    Send 6-digit email verification code (OTP) for user registration
 * @route   POST /api/auth/send-otp
 * @access  Public
 */
const sendRegistrationOtp = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  // Validation
  if (!name || !name.trim()) {
    return sendError(res, {
      statusCode: 400,
      message: 'Full name is required',
    });
  }

  if (!email || !email.trim()) {
    return sendError(res, {
      statusCode: 400,
      message: 'Email address is required',
    });
  }

  const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,})+$/;
  const normalizedEmail = email.toLowerCase().trim();

  if (!emailRegex.test(normalizedEmail)) {
    return sendError(res, {
      statusCode: 400,
      message: 'Please provide a valid email address',
    });
  }

  if (!password || password.length < 6) {
    return sendError(res, {
      statusCode: 400,
      message: 'Password must be at least 6 characters long',
    });
  }

  // Check if user already exists
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return sendError(res, {
      statusCode: 400,
      message: 'An account with this email address already exists. Please login.',
    });
  }

  // Generate 6-digit numeric OTP code
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  // Clear any previous unverified OTP for this email
  await EmailVerification.deleteMany({ email: normalizedEmail });

  // Save new verification OTP document (TTL index will auto-expire in 10 mins)
  await EmailVerification.create({
    email: normalizedEmail,
    otp,
    name: name.trim(),
    role: normalizeRole(role),
  });

  // Dispatch OTP email via Nodemailer
  try {
    await emailService.sendVerificationOtpEmail({
      email: normalizedEmail,
      otp,
      name: name.trim(),
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: `A 6-digit verification code has been sent to ${normalizedEmail}. Please check your inbox.`,
      data: {
        email: normalizedEmail,
        expiresIn: '10 minutes',
      },
    });
  } catch (emailErr) {
    console.error('[Auth] Error sending verification email:', emailErr);
    return sendError(res, {
      statusCode: 500,
      message: `Failed to send verification email to ${normalizedEmail}. Please ensure the email is valid and SMTP is configured.`,
    });
  }
});

/**
 * @desc    Verify 6-digit OTP and complete account registration
 * @route   POST /api/auth/verify-register
 * @access  Public
 */
const verifyOtpAndRegister = asyncHandler(async (req, res) => {
  const { name, email, password, role, otp } = req.body;

  if (!email || !otp) {
    return sendError(res, {
      statusCode: 400,
      message: 'Email address and 6-digit verification code are required',
    });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const trimmedOtp = otp.toString().trim();

  // Check if user already exists
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return sendError(res, {
      statusCode: 400,
      message: 'An account with this email already exists. Please login.',
    });
  }

  // Verify OTP in EmailVerification collection
  const verificationRecord = await EmailVerification.findOne({
    email: normalizedEmail,
    otp: trimmedOtp,
  });

  if (!verificationRecord) {
    return sendError(res, {
      statusCode: 400,
      message: 'Invalid or expired verification code. Please check your code or request a new one.',
    });
  }

  // Validation
  if (!name || !name.trim()) {
    return sendError(res, {
      statusCode: 400,
      message: 'Full name is required',
    });
  }

  if (!password || password.length < 6) {
    return sendError(res, {
      statusCode: 400,
      message: 'Password must be at least 6 characters long',
    });
  }

  // Create verified user
  const normalizedUserRole = normalizeRole(role || verificationRecord.role);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: normalizedUserRole,
  });

  // Delete all used verification records for this email
  await EmailVerification.deleteMany({ email: normalizedEmail });

  // Generate JWT token
  const token = generateToken(user);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account verified and registered successfully!',
    data: {
      user: {
        id: user._id,
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
      token,
    },
  });
});

/**
 * @desc    Resend 6-digit OTP code to email
 * @route   POST /api/auth/resend-otp
 * @access  Public
 */
const resendRegistrationOtp = asyncHandler(async (req, res) => {
  const { email, name } = req.body;

  if (!email || !email.trim()) {
    return sendError(res, {
      statusCode: 400,
      message: 'Email address is required',
    });
  }

  const normalizedEmail = email.toLowerCase().trim();

  // Check if user already exists
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return sendError(res, {
      statusCode: 400,
      message: 'An account with this email address already exists. Please login.',
    });
  }

  // Generate new 6-digit numeric OTP code
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  // Clear previous OTPs
  await EmailVerification.deleteMany({ email: normalizedEmail });

  // Save new OTP
  await EmailVerification.create({
    email: normalizedEmail,
    otp,
    name: name ? name.trim() : 'Caregiver',
  });

  // Send email
  try {
    await emailService.sendVerificationOtpEmail({
      email: normalizedEmail,
      otp,
      name: name ? name.trim() : 'Caregiver',
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: `A new 6-digit verification code has been sent to ${normalizedEmail}`,
    });
  } catch (emailErr) {
    console.error('[Auth] Error resending verification email:', emailErr);
    return sendError(res, {
      statusCode: 500,
      message: 'Failed to send verification email. Please try again.',
    });
  }
});

/**
 * @desc    Direct registration fallback (if verification is bypassable or legacy)
 * @route   POST /api/auth/register
 * @access  Public
 */
const registerUser = asyncHandler(async (req, res) => {
  // If OTP is provided in register endpoint, route directly through OTP verification
  if (req.body.otp) {
    return verifyOtpAndRegister(req, res);
  }
  // Otherwise, initiate OTP dispatch
  return sendRegistrationOtp(req, res);
});

/**
 * @desc    Authenticate user & get JWT token
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Validation
  if (!email || !password) {
    return sendError(res, {
      statusCode: 400,
      message: 'Please provide both email and password',
    });
  }

  const normalizedEmail = email.toLowerCase().trim();

  // Find user by email
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    return sendError(res, {
      statusCode: 401,
      message: 'Invalid email or password',
    });
  }

  // Verify password using bcrypt
  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    return sendError(res, {
      statusCode: 401,
      message: 'Invalid email or password',
    });
  }

  // Generate JWT token
  const token = generateToken(user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login successful',
    data: {
      user: {
        id: user._id,
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
      token,
    },
  });
});

/**
 * @desc    Get current logged in user profile
 * @route   GET /api/auth/me (or /api/auth/profile)
 * @access  Private (JWT protected)
 */
const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile retrieved successfully',
    data: {
      user: {
        id: req.user._id,
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        createdAt: req.user.createdAt,
      },
    },
  });
});

/**
 * @desc    Update user profile
 * @route   PUT /api/auth/profile
 * @access  Private (JWT protected)
 */
const updateUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    return sendError(res, {
      statusCode: 404,
      message: 'User not found',
    });
  }

  if (req.body.name) {
    user.name = req.body.name.trim();
  }

  if (req.body.email && req.body.email.toLowerCase().trim() !== user.email) {
    const newEmail = req.body.email.toLowerCase().trim();
    const existing = await User.findOne({ email: newEmail });
    if (existing) {
      return sendError(res, {
        statusCode: 400,
        message: 'This email is already in use by another account',
      });
    }
    user.email = newEmail;
  }

  if (req.body.password) {
    if (req.body.password.length < 6) {
      return sendError(res, {
        statusCode: 400,
        message: 'New password must be at least 6 characters long',
      });
    }
    user.password = req.body.password;
  }

  const updatedUser = await user.save();
  const token = generateToken(updatedUser);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile updated successfully',
    data: {
      user: {
        id: updatedUser._id,
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        updatedAt: updatedUser.updatedAt,
      },
      token,
    },
  });
});

/**
 * @desc    Delete user account/profile
 * @route   DELETE /api/auth/profile
 * @access  Private (JWT protected)
 */
const deleteUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    return sendError(res, {
      statusCode: 404,
      message: 'User not found',
    });
  }

  await User.findByIdAndDelete(req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'User profile deleted successfully',
    data: null,
  });
});

/**
 * @desc    Send 6-digit OTP code to email for password reset
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email || !email.trim()) {
    return sendError(res, {
      statusCode: 400,
      message: 'Please provide your registered email address',
    });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,})+$/;
  if (!emailRegex.test(normalizedEmail)) {
    return sendError(res, {
      statusCode: 400,
      message: 'Please provide a valid email address',
    });
  }

  // Check if account exists
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    return sendError(res, {
      statusCode: 404,
      message: 'No account registered with this email address. Please check your email or register.',
    });
  }

  // Generate 6-digit numeric OTP code
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  // Clear previous password reset requests for this email
  await PasswordReset.deleteMany({ email: normalizedEmail });

  // Save new password reset record (auto-expires in 10 mins via MongoDB TTL)
  await PasswordReset.create({
    email: normalizedEmail,
    otp,
  });

  // Send password reset email
  try {
    await emailService.sendPasswordResetOtpEmail({
      email: normalizedEmail,
      otp,
      name: user.name || 'Caregiver',
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: `A 6-digit password reset code has been sent to ${normalizedEmail}. Please check your inbox.`,
      data: {
        email: normalizedEmail,
        expiresIn: '10 minutes',
      },
    });
  } catch (emailErr) {
    console.error('[Auth] Error sending password reset email:', emailErr);
    return sendError(res, {
      statusCode: 500,
      message: 'Failed to send password reset email. Please ensure your email is correct and try again.',
    });
  }
});

/**
 * @desc    Verify OTP and reset password
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;

  if (!email || !otp || !newPassword) {
    return sendError(res, {
      statusCode: 400,
      message: 'Email, 6-digit verification code, and new password are required',
    });
  }

  if (newPassword.length < 6) {
    return sendError(res, {
      statusCode: 400,
      message: 'New password must be at least 6 characters long',
    });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const trimmedOtp = otp.toString().trim();

  // Verify OTP
  const resetRecord = await PasswordReset.findOne({
    email: normalizedEmail,
    otp: trimmedOtp,
  });

  if (!resetRecord) {
    return sendError(res, {
      statusCode: 400,
      message: 'Invalid or expired verification code. Please check your code or request a new one.',
    });
  }

  // Find user
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    return sendError(res, {
      statusCode: 404,
      message: 'User account not found',
    });
  }

  // Update password (triggers bcrypt hashing in User pre-save hook)
  user.password = newPassword;
  await user.save();

  // Delete all used password reset requests for this email
  await PasswordReset.deleteMany({ email: normalizedEmail });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Your password has been reset successfully! You can now log in with your new password.',
    data: {
      email: normalizedEmail,
    },
  });
});

module.exports = {
  sendRegistrationOtp,
  verifyOtpAndRegister,
  resendRegistrationOtp,
  registerUser,
  loginUser,
  getMe,
  updateUserProfile,
  deleteUserProfile,
  forgotPassword,
  resetPassword,
};
