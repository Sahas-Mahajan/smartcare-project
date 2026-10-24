const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const deviceService = require('../services/deviceService');

/**
 * @desc    Get all registered IoT devices
 * @route   GET /api/devices
 * @access  Public / Client
 */
const getDevices = asyncHandler(async (req, res) => {
  const devices = await deviceService.getAllDevices();

  return sendSuccess(res, {
    statusCode: 200,
    data: devices,
    meta: {
      count: devices.length,
    },
  });
});

/**
 * @desc    Get a single device by deviceId
 * @route   GET /api/devices/:deviceId
 * @access  Public / Client
 */
const getDevice = asyncHandler(async (req, res) => {
  const { deviceId } = req.params;

  if (!deviceId) {
    return sendError(res, {
      statusCode: 400,
      message: 'deviceId parameter is required',
    });
  }

  const device = await deviceService.getDeviceById(deviceId);

  if (!device) {
    return sendError(res, {
      statusCode: 404,
      message: `Device with ID '${deviceId}' not found`,
    });
  }

  return sendSuccess(res, {
    statusCode: 200,
    data: device,
  });
});

module.exports = {
  getDevices,
  getDevice,
};
