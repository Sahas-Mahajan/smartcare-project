const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const emailService = require('../services/emailService');

const VALID_TYPES = ['FALL', 'HIGH_HEART_RATE', 'LOW_HEART_RATE', 'GPS_LOST', 'DEVICE_OFFLINE'];

/**
 * @desc    Get notification service readiness and configuration status
 * @route   GET /api/notifications/status
 * @access  Public / Admin
 */
const getNotificationStatus = asyncHandler(async (req, res) => {
  const status = emailService.getServiceStatus();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notification service status retrieved successfully',
    data: status,
  });
});

/**
 * @desc    Verify SMTP transporter connection with mail provider
 * @route   POST /api/notifications/verify-smtp
 * @access  Public / Admin
 */
const verifySmtp = asyncHandler(async (req, res) => {
  const result = await emailService.verifySmtpConnection();
  if (!result.connected) {
    return sendError(res, {
      statusCode: 400,
      message: `SMTP verification failed: ${result.message}`,
      data: result,
    });
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: 'SMTP connection verified successfully',
    data: result,
  });
});

/**
 * @desc    Test send email alert for any of the 5 supported types (forces delivery for testing)
 * @route   POST /api/notifications/test-email
 * @access  Public / Admin
 */
const testEmailNotification = asyncHandler(async (req, res) => {
  const {
    type = 'FALL',
    deviceId = 'ESP32-001',
    recipient = null,
    fallEvent = null,
    vitals = null,
    customMessage = null,
  } = req.body;

  const normalizedType = String(type).toUpperCase();
  if (!VALID_TYPES.includes(normalizedType)) {
    return sendError(res, {
      statusCode: 400,
      message: `Invalid alert type '${type}'. Must be one of: ${VALID_TYPES.join(', ')}`,
    });
  }

  // Build simulated alert payload for the test email
  const sampleAlert = {
    deviceId: String(deviceId).trim().toUpperCase(),
    type: normalizedType,
    severity: normalizedType === 'FALL' ? 'CRITICAL' : 'WARNING',
    title: `[Test Notification] SmartCare ${normalizedType} Alert`,
    message: customMessage || `This is a test notification for alert type ${normalizedType} on device ${deviceId}.`,
    timestamp: new Date(),
  };

  // Sample fall event telemetry if testing FALL alert and not supplied
  const sampleFall = normalizedType === 'FALL' ? {
    deviceId: sampleAlert.deviceId,
    timestamp: new Date(),
    severity: 'CRITICAL',
    confidence: 96,
    impactMagnitude: 3.45,
    orientationChange: 74,
    inactivityDetected: true,
    latitude: 19.9975,
    longitude: 73.7898,
    ...fallEvent,
  } : null;

  // Sample vitals telemetry if testing heart rate and not supplied
  const sampleVitals = (normalizedType === 'HIGH_HEART_RATE' || normalizedType === 'LOW_HEART_RATE') ? {
    deviceId: sampleAlert.deviceId,
    timestamp: new Date(),
    heartRate: normalizedType === 'HIGH_HEART_RATE' ? 138 : 42,
    gps: {
      latitude: 19.9975,
      longitude: 73.7898,
    },
    ...vitals,
  } : null;

  const result = await emailService.sendEmailAlert({
    type: normalizedType,
    alert: sampleAlert,
    fallEvent: sampleFall,
    vitals: sampleVitals,
    recipients: recipient,
    force: true, // Force send regardless of ENABLE_EMAIL_ALERTS=false for testing
  });

  if (!result.sent && result.error) {
    return sendError(res, {
      statusCode: 500,
      message: `Failed to send test email: ${result.error}`,
      data: result,
    });
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: result.simulated
      ? 'Test email simulated successfully (SMTP not configured with live credentials)'
      : 'Test email dispatched successfully',
    data: {
      alertType: normalizedType,
      deviceId: sampleAlert.deviceId,
      result,
    },
  });
});

module.exports = {
  getNotificationStatus,
  verifySmtp,
  testEmailNotification,
};
