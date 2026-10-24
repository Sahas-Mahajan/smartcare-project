const { sendError } = require('../utils/apiResponse');

/**
 * Middleware to validate incoming sensor data payload from hardware / HTTP clients
 */
const validateSensorData = (req, res, next) => {
  const { deviceId, timestamp, heartRate, accelerometer, gyroscope, gps } = req.body;
  const errors = [];

  // 1. Device ID Validation (Required)
  if (!deviceId || typeof deviceId !== 'string' || deviceId.trim().length === 0) {
    errors.push('deviceId is required and must be a non-empty string');
  }

  // 2. Timestamp Validation (Optional, defaults to now if omitted)
  if (timestamp !== undefined && timestamp !== null) {
    const parsedDate = new Date(timestamp);
    if (isNaN(parsedDate.getTime())) {
      errors.push('timestamp must be a valid ISO-8601 date string or timestamp');
    }
  }

  // 3. Heart Rate Validation (Optional)
  if (heartRate !== undefined && heartRate !== null) {
    if (typeof heartRate !== 'number' || isNaN(heartRate)) {
      errors.push('heartRate must be a valid numeric value');
    } else if (heartRate < 0 || heartRate > 300) {
      errors.push('heartRate must be between 0 and 300 bpm');
    }
  }

  // 4. Accelerometer Validation (Optional)
  if (accelerometer !== undefined && accelerometer !== null) {
    if (typeof accelerometer !== 'object' || Array.isArray(accelerometer)) {
      errors.push('accelerometer must be an object containing x, y, and z numbers');
    } else {
      if (accelerometer.x !== undefined && accelerometer.x !== null && typeof accelerometer.x !== 'number') {
        errors.push('accelerometer.x must be a number');
      }
      if (accelerometer.y !== undefined && accelerometer.y !== null && typeof accelerometer.y !== 'number') {
        errors.push('accelerometer.y must be a number');
      }
      if (accelerometer.z !== undefined && accelerometer.z !== null && typeof accelerometer.z !== 'number') {
        errors.push('accelerometer.z must be a number');
      }
    }
  }

  // 5. Gyroscope Validation (Optional)
  if (gyroscope !== undefined && gyroscope !== null) {
    if (typeof gyroscope !== 'object' || Array.isArray(gyroscope)) {
      errors.push('gyroscope must be an object containing x, y, and z numbers');
    } else {
      if (gyroscope.x !== undefined && gyroscope.x !== null && typeof gyroscope.x !== 'number') {
        errors.push('gyroscope.x must be a number');
      }
      if (gyroscope.y !== undefined && gyroscope.y !== null && typeof gyroscope.y !== 'number') {
        errors.push('gyroscope.y must be a number');
      }
      if (gyroscope.z !== undefined && gyroscope.z !== null && typeof gyroscope.z !== 'number') {
        errors.push('gyroscope.z must be a number');
      }
    }
  }

  // 6. GPS Validation (Optional)
  if (gps !== undefined && gps !== null) {
    if (typeof gps !== 'object' || Array.isArray(gps)) {
      errors.push('gps must be an object with latitude, longitude, speed, satellites, hdop, fix');
    } else {
      if (gps.latitude !== undefined && gps.latitude !== null) {
        if (typeof gps.latitude !== 'number' || gps.latitude < -90 || gps.latitude > 90) {
          errors.push('gps.latitude must be a number between -90 and 90');
        }
      }
      if (gps.longitude !== undefined && gps.longitude !== null) {
        if (typeof gps.longitude !== 'number' || gps.longitude < -180 || gps.longitude > 180) {
          errors.push('gps.longitude must be a number between -180 and 180');
        }
      }
      if (gps.speed !== undefined && gps.speed !== null && (typeof gps.speed !== 'number' || gps.speed < 0)) {
        errors.push('gps.speed must be a non-negative number');
      }
      if (gps.satellites !== undefined && gps.satellites !== null && (typeof gps.satellites !== 'number' || gps.satellites < 0)) {
        errors.push('gps.satellites must be a non-negative integer');
      }
      if (gps.hdop !== undefined && gps.hdop !== null && (typeof gps.hdop !== 'number' || gps.hdop < 0)) {
        errors.push('gps.hdop must be a non-negative number');
      }
      if (gps.fix !== undefined && gps.fix !== null && typeof gps.fix !== 'boolean') {
        errors.push('gps.fix must be a boolean');
      }
    }
  }

  if (errors.length > 0) {
    return sendError(res, {
      statusCode: 400,
      message: 'Validation failed for sensor data',
      errors,
    });
  }

  next();
};

module.exports = {
  validateSensorData,
};
