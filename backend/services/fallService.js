const mongoose = require('mongoose');
const FallEvent = require('../models/FallEvent');
const Alert = require('../models/Alert');
const { emitFallAlert } = require('../socket/socketEmitter');
const emailService = require('./emailService');

/**
 * Create a new fall event and trigger zero-delay real-time alert broadcast + email notification
 * @param {Object} data Fall event details
 */
const createFallEvent = async (data) => {
  const {
    deviceId,
    timestamp,
    severity = 'CRITICAL',
    confidence = 94,
    impactMagnitude = 3.2,
    orientationChange = 68,
    inactivityDetected = true,
    latitude = null,
    longitude = null,
    description = 'Sudden acceleration drop followed by rapid impact tilt detected',
    recipients = null,
  } = data;

  const normalizedDeviceId = String(deviceId || 'ESP32-001').trim().toUpperCase();
  const fallTimestamp = timestamp ? new Date(timestamp) : new Date();

  // 1. Create and save FallEvent
  const fallEvent = await FallEvent.create({
    deviceId: normalizedDeviceId,
    timestamp: fallTimestamp,
    status: 'DETECTED',
    severity: severity.toUpperCase(),
    confidence,
    impactMagnitude,
    orientationChange,
    inactivityDetected,
    latitude,
    longitude,
    description,
  });

  // 2. Create corresponding Alert
  const alert = await Alert.create({
    deviceId: normalizedDeviceId,
    type: 'FALL',
    severity: 'CRITICAL',
    title: `🚨 Emergency Fall Detected on ${normalizedDeviceId}`,
    message: `${description}. Impact: ${impactMagnitude}g, Tilt: ${orientationChange}°, Confidence: ${confidence}%.`,
    timestamp: fallTimestamp,
    relatedFallEvent: fallEvent._id,
    read: false,
  });

  // 3. Emit zero-delay real-time WebSocket alert to all listening clients
  emitFallAlert(normalizedDeviceId, fallEvent.toObject(), alert.toObject());

  // 4. Asynchronously dispatch emergency email notification (non-blocking)
  emailService
    .sendEmailAlert({
      type: 'FALL',
      alert: alert.toObject(),
      fallEvent: fallEvent.toObject(),
      recipients,
    })
    .then(async (result) => {
      if (result && result.sent) {
        await Alert.findByIdAndUpdate(alert._id, {
          $set: {
            'emailNotification.sent': true,
            'emailNotification.recipients': result.recipients || [],
            'emailNotification.timestamp': new Date(),
          },
        });
      } else if (result && result.error) {
        await Alert.findByIdAndUpdate(alert._id, {
          $set: {
            'emailNotification.sent': false,
            'emailNotification.error': result.error,
          },
        });
      }
    })
    .catch((err) => {
      console.error(`[FallService] Async email notification error: ${err.message}`);
    });

  return {
    fallEvent,
    alert,
  };
};

/**
 * Fetch fall events for a specific device with filtering and pagination
 * @param {String} deviceId
 * @param {Object} options { page, limit, status, severity }
 */
const getFallsByDevice = async (deviceId, options = {}) => {
  const normalizedDeviceId = deviceId.trim().toUpperCase();
  const page = Math.max(1, parseInt(options.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(options.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const query = {
    deviceId: { $regex: new RegExp(`^${normalizedDeviceId}$`, 'i') },
  };

  if (options.status) {
    query.status = options.status.toUpperCase();
  }

  if (options.severity) {
    query.severity = options.severity.toUpperCase();
  }

  const [falls, total] = await Promise.all([
    FallEvent.find(query)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    FallEvent.countDocuments(query),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    falls,
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
};

/**
 * Fetch a single fall event by its ObjectId
 * @param {String} fallId
 */
const getFallById = async (fallId) => {
  if (!mongoose.Types.ObjectId.isValid(fallId)) {
    return null;
  }
  return await FallEvent.findById(fallId).lean();
};

/**
 * Update/Acknowledge a fall event status
 * @param {String} fallId
 * @param {String} status 'ACKNOWLEDGED' | 'RESOLVED'
 */
const updateFallStatus = async (fallId, status = 'ACKNOWLEDGED') => {
  if (!mongoose.Types.ObjectId.isValid(fallId)) {
    return null;
  }
  return await FallEvent.findByIdAndUpdate(
    fallId,
    { $set: { status: status.toUpperCase() } },
    { new: true }
  ).lean();
};

module.exports = {
  createFallEvent,
  getFallsByDevice,
  getFallById,
  updateFallStatus,
};
