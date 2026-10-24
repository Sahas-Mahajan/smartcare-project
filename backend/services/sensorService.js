const mongoose = require('mongoose');
const SensorReading = require('../models/SensorReading');
const { emitSensorData, emitFallAlert, emitAlert } = require('../socket/socketEmitter');

// In-memory telemetry cache as a resilient fallback if MongoDB is down or empty
const latestReadingsCache = new Map();
const inMemoryHistory = [];

// Cooldown tracker for alert emails to prevent email spam from high-frequency telemetry POSTs
const alertEmailCooldowns = new Map(); // key: `${deviceId}_${type}` -> timestamp ms
const ALERT_EMAIL_COOLDOWN_MS = 60 * 1000; // 60-second cooldown per alert type per device

/**
 * Determine if an email alert should be sent based on cooldown rules
 */
const shouldDispatchAlertEmail = (deviceId, type) => {
  const key = `${deviceId}_${type}`;
  const lastSent = alertEmailCooldowns.get(key) || 0;
  const now = Date.now();
  if (now - lastSent >= ALERT_EMAIL_COOLDOWN_MS) {
    alertEmailCooldowns.set(key, now);
    return true;
  }
  console.log(`[SensorService] ⏳ Cooldown active for [${type}] on ${deviceId} (sent ${Math.round((now - lastSent) / 1000)}s ago, debounce window is 60s)`);
  return false;
};

/**
 * Ingest sensor telemetry, persist reading, and emit real-time updates via Socket.IO
 * @param {Object} data - Normalized sensor reading object
 */
const ingestSensorData = async (data) => {
  const normalizedDeviceId = String(data.deviceId || 'SmartCare_C3_01').trim().toUpperCase();
  const timestamp = data.timestamp ? new Date(data.timestamp) : new Date();

  const formattedPayload = {
    ...data,
    deviceId: normalizedDeviceId,
    timestamp,
  };

  // 1. Update in-memory fallback cache
  latestReadingsCache.set(normalizedDeviceId, formattedPayload);
  inMemoryHistory.unshift(formattedPayload);
  if (inMemoryHistory.length > 500) inMemoryHistory.pop();

  // 2. Persist to MongoDB & Update Device status (with graceful catch if offline/unavailable)
  let savedReading = null;
  const isDbReady = mongoose.connection.readyState === 1;
  try {
    if (isDbReady && SensorReading && typeof SensorReading.create === 'function') {
      savedReading = await SensorReading.create(formattedPayload);
    }
  } catch (dbError) {
    console.warn('[SensorService] MongoDB save skipped/unavailable:', dbError.message);
  }

  // Update Device Online Activity & Sensor Status in MongoDB
  try {
    if (isDbReady) {
      const deviceService = require('./deviceService');
      await deviceService.updateDeviceActivity(normalizedDeviceId, timestamp, formattedPayload);
    }
  } catch (devErr) {
    console.warn('[SensorService] Device activity update warning:', devErr.message);
  }

  const activeData = savedReading ? savedReading.toObject() : formattedPayload;

  // 3. Emit real-time telemetry and online status via WebSockets to connected React dashboards
  try {
    emitSensorData(normalizedDeviceId, activeData);
    const { emitDeviceStatus } = require('../socket/socketEmitter');
    emitDeviceStatus(normalizedDeviceId, { status: 'ONLINE', lastSeen: timestamp });
  } catch (socketError) {
    console.warn('[SensorService] Socket emission error:', socketError.message);
  }

  const impactG = Number(activeData.accelerometer?.impactG ?? 1.0);
  const heartRate = Number(activeData.heartRate ?? 0);

  // 4. Threshold evaluations for emergency notifications:
  // - Critical Fall: Impact force >= 1.4G (or status explicitly FALL_DETECTED with impact >= 1.4G)
  // - Low Heart Rate: 0 < heartRate < 60 BPM
  // - High Heart Rate: heartRate > 100 BPM
  const isFall = impactG >= 1.4 || (activeData.status === 'FALL_DETECTED' && impactG >= 1.4);
  const isLowHeartRate = heartRate > 0 && heartRate < 60;
  const isHighHeartRate = heartRate > 100;

  // Case A: Critical Fall Detected
  if (isFall) {
    try {
      const FallEvent = require('../models/FallEvent');
      const Alert = require('../models/Alert');
      const emailService = require('./emailService');

      let savedFallEvent = null;
      try {
        if (isDbReady && FallEvent && typeof FallEvent.create === 'function') {
          savedFallEvent = await FallEvent.create({
            deviceId: normalizedDeviceId,
            timestamp: activeData.timestamp || new Date(),
            status: 'DETECTED',
            severity: 'CRITICAL',
            confidence: 96,
            impactMagnitude: impactG,
            orientationChange: 68,
            inactivityDetected: true,
            latitude: activeData.gps?.latitude || 21.3500,
            longitude: activeData.gps?.longitude || 74.8833,
            description: `Sudden impact force of ${impactG}G (>= 1.4G threshold) detected by hardware device`,
          });
        }
      } catch (fallErr) {
        console.warn('[SensorService] FallEvent persist warning:', fallErr.message);
      }

      const fallEvent = savedFallEvent ? savedFallEvent.toObject() : {
        deviceId: normalizedDeviceId,
        impactMagnitude: impactG,
        impactG,
        orientationChange: 68,
        confidence: 96,
        latitude: activeData.gps?.latitude || 21.3500,
        longitude: activeData.gps?.longitude || 74.8833,
        timestamp: activeData.timestamp || new Date().toISOString(),
        gps: activeData.gps,
        severity: 'CRITICAL',
        status: 'DETECTED',
      };

      let savedAlert = null;
      try {
        if (isDbReady && Alert && typeof Alert.create === 'function') {
          savedAlert = await Alert.create({
            deviceId: normalizedDeviceId,
            type: 'FALL',
            severity: 'CRITICAL',
            title: 'CRITICAL FALL DETECTED',
            message: `Critical Fall: Impact of ${impactG}G detected on device ${normalizedDeviceId}`,
            relatedFallEvent: savedFallEvent ? savedFallEvent._id : null,
            timestamp: activeData.timestamp || new Date(),
          });
        }
      } catch (alertErr) {
        console.warn('[SensorService] Alert persist warning:', alertErr.message);
      }

      const alertObj = savedAlert ? savedAlert.toObject() : {
        title: 'CRITICAL FALL DETECTED',
        message: `Critical Fall: Impact of ${impactG}G detected on ${normalizedDeviceId}`,
        type: 'FALL',
        severity: 'CRITICAL',
        deviceId: normalizedDeviceId,
        timestamp: activeData.timestamp || new Date().toISOString(),
      };

      // Emit zero-delay socket alert
      emitFallAlert(normalizedDeviceId, fallEvent, alertObj);

      // Dispatch emergency email notification to caregiver if not rate-limited
      if (shouldDispatchAlertEmail(normalizedDeviceId, 'FALL')) {
        emailService.sendEmailAlert({
          type: 'FALL',
          alert: alertObj,
          fallEvent,
          vitals: activeData,
        }).catch((mailErr) => {
          console.warn('[SensorService] Background fall email alert warning:', mailErr.message);
        });
      }
    } catch (alertError) {
      console.error('[SensorService] Fall alert processing error:', alertError.message);
    }
  }

  // Case B: Low Heart Rate Detected (< 60 BPM)
  if (isLowHeartRate) {
    try {
      const Alert = require('../models/Alert');
      const emailService = require('./emailService');

      let savedAlert = null;
      try {
        if (isDbReady && Alert && typeof Alert.create === 'function') {
          savedAlert = await Alert.create({
            deviceId: normalizedDeviceId,
            type: 'LOW_HEART_RATE',
            severity: heartRate < 45 ? 'CRITICAL' : 'WARNING',
            title: 'LOW HEART RATE DETECTED',
            message: `Low Heart Rate Alert: Measured ${heartRate} BPM (below normal range of 60–100 BPM) on device ${normalizedDeviceId}`,
            timestamp: activeData.timestamp || new Date(),
          });
        }
      } catch (alertErr) {
        console.warn('[SensorService] Low HR Alert persist warning:', alertErr.message);
      }

      const alertObj = savedAlert ? savedAlert.toObject() : {
        title: 'LOW HEART RATE DETECTED',
        message: `Low Heart Rate Alert: Measured ${heartRate} BPM on ${normalizedDeviceId}`,
        type: 'LOW_HEART_RATE',
        severity: heartRate < 45 ? 'CRITICAL' : 'WARNING',
        deviceId: normalizedDeviceId,
        timestamp: activeData.timestamp || new Date().toISOString(),
      };

      emitAlert(normalizedDeviceId, alertObj);

      if (shouldDispatchAlertEmail(normalizedDeviceId, 'LOW_HEART_RATE')) {
        emailService.sendEmailAlert({
          type: 'LOW_HEART_RATE',
          alert: alertObj,
          vitals: activeData,
        }).catch((mailErr) => {
          console.warn('[SensorService] Background low HR email alert warning:', mailErr.message);
        });
      }
    } catch (hrErr) {
      console.error('[SensorService] Low HR alert processing error:', hrErr.message);
    }
  }

  // Case C: High Heart Rate Detected (> 100 BPM)
  if (isHighHeartRate) {
    try {
      const Alert = require('../models/Alert');
      const emailService = require('./emailService');

      let savedAlert = null;
      try {
        if (isDbReady && Alert && typeof Alert.create === 'function') {
          savedAlert = await Alert.create({
            deviceId: normalizedDeviceId,
            type: 'HIGH_HEART_RATE',
            severity: heartRate > 140 ? 'CRITICAL' : 'WARNING',
            title: 'HIGH HEART RATE DETECTED',
            message: `High Heart Rate Alert: Measured ${heartRate} BPM (above normal range of 60–100 BPM) on device ${normalizedDeviceId}`,
            timestamp: activeData.timestamp || new Date(),
          });
        }
      } catch (alertErr) {
        console.warn('[SensorService] High HR Alert persist warning:', alertErr.message);
      }

      const alertObj = savedAlert ? savedAlert.toObject() : {
        title: 'HIGH HEART RATE DETECTED',
        message: `High Heart Rate Alert: Measured ${heartRate} BPM on ${normalizedDeviceId}`,
        type: 'HIGH_HEART_RATE',
        severity: heartRate > 140 ? 'CRITICAL' : 'WARNING',
        deviceId: normalizedDeviceId,
        timestamp: activeData.timestamp || new Date().toISOString(),
      };

      emitAlert(normalizedDeviceId, alertObj);

      if (shouldDispatchAlertEmail(normalizedDeviceId, 'HIGH_HEART_RATE')) {
        emailService.sendEmailAlert({
          type: 'HIGH_HEART_RATE',
          alert: alertObj,
          vitals: activeData,
        }).catch((mailErr) => {
          console.warn('[SensorService] Background high HR email alert warning:', mailErr.message);
        });
      }
    } catch (hrErr) {
      console.error('[SensorService] High HR alert processing error:', hrErr.message);
    }
  }

  return { reading: activeData };
};

/**
 * Retrieve latest reading for a given deviceId
 * @param {String} deviceId
 */
const getLatestReading = async (deviceId) => {
  const normalizedDeviceId = String(deviceId || 'SmartCare_C3_01').trim().toUpperCase();

  try {
    if (SensorReading) {
      const reading = await SensorReading.findOne({ deviceId: normalizedDeviceId })
        .sort({ timestamp: -1, createdAt: -1 })
        .lean();
      if (reading) return reading;
    }
  } catch (err) {
    console.warn('[SensorService] Database query fallback:', err.message);
  }

  // Fallback to in-memory cache if database returned null or is unavailable
  return latestReadingsCache.get(normalizedDeviceId) || null;
};

/**
 * Retrieve historical sensor readings with pagination and date filters
 * @param {String} deviceId
 * @param {Object} filters - { startDate, endDate, limit, page }
 */
const getSensorHistory = async (deviceId, filters = {}) => {
  const normalizedDeviceId = String(deviceId || 'SmartCare_C3_01').trim().toUpperCase();
  const { startDate, endDate, limit = 50, page = 1 } = filters;

  const parsedLimit = Math.max(1, parseInt(limit, 10) || 50);
  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const skip = (parsedPage - 1) * parsedLimit;

  try {
    if (SensorReading) {
      const query = { deviceId: normalizedDeviceId };

      if (startDate || endDate) {
        query.timestamp = {};
        if (startDate) query.timestamp.$gte = new Date(startDate);
        if (endDate) query.timestamp.$lte = new Date(endDate);
      }

      const [readings, total] = await Promise.all([
        SensorReading.find(query)
          .sort({ timestamp: -1, createdAt: -1 })
          .skip(skip)
          .limit(parsedLimit)
          .lean(),
        SensorReading.countDocuments(query),
      ]);

      if (readings && readings.length > 0) {
        return {
          readings,
          pagination: {
            total,
            page: parsedPage,
            limit: parsedLimit,
            totalPages: Math.ceil(total / parsedLimit) || 1,
          },
        };
      }
    }
  } catch (err) {
    console.warn('[SensorService] History DB query fallback:', err.message);
  }

  // In-memory fallback
  const filtered = inMemoryHistory.filter((item) => item.deviceId === normalizedDeviceId);
  const paginated = filtered.slice(skip, skip + parsedLimit);

  return {
    readings: paginated,
    pagination: {
      total: filtered.length,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(filtered.length / parsedLimit) || 1,
    },
  };
};

module.exports = {
  ingestSensorData,
  getLatestReading,
  getSensorHistory,
};
