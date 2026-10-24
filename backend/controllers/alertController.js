const mongoose = require('mongoose');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const alertService = require('../services/alertService');

/**
 * @desc    Create and emit new real-time alert
 * @route   POST /api/alerts
 * @access  Public / Device / Client
 */
const createAlert = asyncHandler(async (req, res) => {
  const { deviceId, type, title, message, severity } = req.body;

  if (!deviceId || !type || !title || !message) {
    return sendError(res, {
      statusCode: 400,
      message: 'deviceId, type, title, and message are required',
    });
  }

  const newAlert = await alertService.createAlert(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Alert created and emitted',
    data: newAlert,
  });
});

/**
 * @desc    Get alerts for a device
 * @route   GET /api/alerts/:deviceId
 * @access  Public / Client
 */
const getAlertsByDevice = asyncHandler(async (req, res) => {
  const { deviceId } = req.params;
  const { page, limit, read, severity, type } = req.query;

  if (!deviceId) {
    return sendError(res, {
      statusCode: 400,
      message: 'deviceId parameter is required',
    });
  }

  const result = await alertService.getAlertsByDevice(deviceId, {
    page,
    limit,
    read,
    severity,
    type,
  });

  return sendSuccess(res, {
    statusCode: 200,
    data: result.alerts,
    meta: {
      ...result.pagination,
      unreadCount: result.unreadCount,
    },
  });
});

/**
 * @desc    Mark an alert as read
 * @route   PUT /api/alerts/:alertId/read
 * @access  Public / Client
 */
const markAlertRead = asyncHandler(async (req, res) => {
  const { alertId } = req.params;

  if (!alertId || !mongoose.Types.ObjectId.isValid(alertId)) {
    return sendError(res, {
      statusCode: 400,
      message: 'A valid MongoDB ObjectId alertId is required',
    });
  }

  const updatedAlert = await alertService.markAlertAsRead(alertId);

  if (!updatedAlert) {
    return sendError(res, {
      statusCode: 404,
      message: `Alert with ID '${alertId}' not found`,
    });
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Alert marked as read successfully',
    data: updatedAlert,
  });
});

module.exports = {
  createAlert,
  getAlertsByDevice,
  markAlertRead,
};

