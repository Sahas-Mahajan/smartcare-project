const mongoose = require('mongoose');
const Alert = require('../models/Alert');
const { emitAlert } = require('../socket/socketEmitter');
const emailService = require('./emailService');

/**
 * Create a new alert, emit in real-time over WebSockets, and trigger email notification
 * @param {Object} data
 */
const createAlert = async (data) => {
  const {
    deviceId,
    type,
    severity = 'INFO',
    title,
    message,
    relatedFallEvent = null,
    vitals = null,
    recipients = null,
  } = data;
  const normalizedDeviceId = String(deviceId || 'ESP32-001').trim().toUpperCase();
  const normalizedType = type.toUpperCase();

  const alert = await Alert.create({
    deviceId: normalizedDeviceId,
    type: normalizedType,
    severity: severity.toUpperCase(),
    title,
    message,
    relatedFallEvent,
    read: false,
    timestamp: new Date(),
  });

  // Emit WebSocket event immediately with zero delay
  emitAlert(normalizedDeviceId, alert.toObject());

  // Asynchronously dispatch email notification (non-blocking)
  emailService
    .sendEmailAlert({
      type: normalizedType,
      alert: alert.toObject(),
      fallEvent: relatedFallEvent,
      vitals,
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
      console.error(`[AlertService] Async email notification error: ${err.message}`);
    });

  return alert;
};

/**
 * Fetch alerts for a specific device with filtering and pagination
 * @param {String} deviceId
 * @param {Object} options { page, limit, read, severity, type }
 */
const getAlertsByDevice = async (deviceId, options = {}) => {
  const normalizedDeviceId = deviceId.trim().toUpperCase();
  const page = Math.max(1, parseInt(options.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(options.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const query = {
    deviceId: { $regex: new RegExp(`^${normalizedDeviceId}$`, 'i') },
  };

  if (options.read !== undefined && options.read !== null && options.read !== '') {
    query.read = options.read === true || options.read === 'true';
  }

  if (options.severity) {
    query.severity = options.severity.toUpperCase();
  }

  if (options.type) {
    query.type = options.type.toUpperCase();
  }

  const [alerts, total, unreadCount] = await Promise.all([
    Alert.find(query)
      .populate('relatedFallEvent')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Alert.countDocuments(query),
    Alert.countDocuments({
      deviceId: { $regex: new RegExp(`^${normalizedDeviceId}$`, 'i') },
      read: false,
    }),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    alerts,
    unreadCount,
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
 * Mark a specific alert as read
 * @param {String} alertId
 */
const markAlertAsRead = async (alertId) => {
  if (!mongoose.Types.ObjectId.isValid(alertId)) {
    return null;
  }

  return await Alert.findByIdAndUpdate(
    alertId,
    { $set: { read: true } },
    { new: true }
  ).populate('relatedFallEvent');
};

module.exports = {
  createAlert,
  getAlertsByDevice,
  markAlertAsRead,
};
