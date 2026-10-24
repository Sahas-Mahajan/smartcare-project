const mongoose = require('mongoose');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const fallService = require('../services/fallService');

/**
 * @desc    Trigger/Simulate a real-time fall event with zero-delay socket alert
 * @route   POST /api/falls/trigger or POST /api/falls
 * @access  Public / Device / Client
 */
const triggerFallEvent = asyncHandler(async (req, res) => {
  const result = await fallService.createFallEvent(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Fall event triggered and zero-delay alert emitted',
    data: result,
  });
});

/**
 * @desc    Get fall events for a device or a single fall event by ID
 * @route   GET /api/falls/:identifier (supports both deviceId e.g. ESP32-001 or ObjectId)
 * @access  Public / Client
 */
const getFallsOrSingleFall = asyncHandler(async (req, res) => {
  const { identifier } = req.params;
  const { page, limit, status, severity } = req.query;

  if (!identifier) {
    return sendError(res, {
      statusCode: 400,
      message: 'Identifier (deviceId or fallId) is required',
    });
  }

  // Check if identifier is a valid 24-character hex MongoDB ObjectId
  if (mongoose.Types.ObjectId.isValid(identifier)) {
    const singleFall = await fallService.getFallById(identifier);
    if (singleFall) {
      return sendSuccess(res, {
        statusCode: 200,
        data: singleFall,
      });
    }
  }

  // If not a single fall by ObjectId, treat identifier as deviceId
  const result = await fallService.getFallsByDevice(identifier, {
    page,
    limit,
    status,
    severity,
  });

  return sendSuccess(res, {
    statusCode: 200,
    data: result.falls,
    meta: result.pagination,
  });
});

/**
 * @desc    Get fall events specifically by deviceId
 * @route   GET /api/falls/device/:deviceId
 * @access  Public / Client
 */
const getFallsByDevice = asyncHandler(async (req, res) => {
  const { deviceId } = req.params;
  const { page, limit, status, severity } = req.query;

  if (!deviceId) {
    return sendError(res, {
      statusCode: 400,
      message: 'deviceId parameter is required',
    });
  }

  const result = await fallService.getFallsByDevice(deviceId, {
    page,
    limit,
    status,
    severity,
  });

  return sendSuccess(res, {
    statusCode: 200,
    data: result.falls,
    meta: result.pagination,
  });
});

/**
 * @desc    Get a single fall event specifically by its ObjectId
 * @route   GET /api/falls/event/:fallId
 * @access  Public / Client
 */
const getFallById = asyncHandler(async (req, res) => {
  const { fallId } = req.params;

  if (!fallId || !mongoose.Types.ObjectId.isValid(fallId)) {
    return sendError(res, {
      statusCode: 400,
      message: 'A valid MongoDB ObjectId fallId parameter is required',
    });
  }

  const fall = await fallService.getFallById(fallId);

  if (!fall) {
    return sendError(res, {
      statusCode: 404,
      message: `Fall event with ID '${fallId}' not found`,
    });
  }

  return sendSuccess(res, {
    statusCode: 200,
    data: fall,
  });
});

/**
 * @desc    Update fall event status (e.g. ACKNOWLEDGED or RESOLVED)
 * @route   PATCH /api/falls/:fallId/status
 * @access  Public / Client
 */
const updateFallStatus = asyncHandler(async (req, res) => {
  const { fallId } = req.params;
  const { status } = req.body;

  if (!fallId || !mongoose.Types.ObjectId.isValid(fallId)) {
    return sendError(res, {
      statusCode: 400,
      message: 'A valid MongoDB ObjectId fallId parameter is required',
    });
  }

  const updated = await fallService.updateFallStatus(fallId, status || 'ACKNOWLEDGED');

  if (!updated) {
    return sendError(res, {
      statusCode: 404,
      message: `Fall event with ID '${fallId}' not found`,
    });
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fall event status updated',
    data: updated,
  });
});

module.exports = {
  triggerFallEvent,
  getFallsOrSingleFall,
  getFallsByDevice,
  getFallById,
  updateFallStatus,
};

