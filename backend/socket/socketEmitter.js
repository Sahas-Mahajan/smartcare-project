const { getIO } = require('./socketServer');

/**
 * Broadcast real-time sensor data reading to subscribed clients
 * @param {String} deviceId
 * @param {Object} sensorData
 */
const emitSensorData = (deviceId, sensorData) => {
  const io = getIO();
  if (!io) return;

  const normalizedDeviceId = String(deviceId || '').trim().toUpperCase();
  const room = `device:${normalizedDeviceId}`;

  const payload = {
    deviceId: normalizedDeviceId,
    timestamp: sensorData.timestamp || new Date().toISOString(),
    heartRate: sensorData.heartRate,
    accelerometer: sensorData.accelerometer,
    gyroscope: sensorData.gyroscope,
    gps: sensorData.gps,
    _id: sensorData._id,
  };

  // Emit to specific device room, global room, and direct broadcast
  io.to(room).to('devices:all').emit('sensor:data', payload);
  io.to(room).to('devices:all').emit('vitals:update', payload);
  io.emit('sensor:data', payload);
  io.emit('vitals:update', payload);

  // If GPS is present, emit dedicated GPS event for map tracking
  if (sensorData.gps && (sensorData.gps.latitude !== null || sensorData.gps.longitude !== null)) {
    io.to(room).to('devices:all').emit('gps:update', {
      deviceId: normalizedDeviceId,
      timestamp: payload.timestamp,
      gps: sensorData.gps,
    });
    io.emit('gps:update', {
      deviceId: normalizedDeviceId,
      timestamp: payload.timestamp,
      gps: sensorData.gps,
    });
  }
};

/**
 * Broadcast critical zero-delay fall alert to all clients
 * @param {String} deviceId
 * @param {Object} fallEvent
 * @param {Object} alert
 */
const emitFallAlert = (deviceId, fallEvent, alert = null) => {
  const io = getIO();
  if (!io) return;

  const normalizedDeviceId = String(deviceId || '').trim().toUpperCase();
  const room = `device:${normalizedDeviceId}`;

  const payload = {
    deviceId: normalizedDeviceId,
    fallEvent,
    alert,
    timestamp: fallEvent?.timestamp || new Date().toISOString(),
    severity: fallEvent?.severity || 'CRITICAL',
    status: fallEvent?.status || 'DETECTED',
  };

  console.log(`[Socket.io] 🚨 EMITTING ZERO-DELAY FALL ALERT for ${normalizedDeviceId}`);

  // Broadcast to device room and global room
  io.to(room).to('devices:all').emit('fall:alert', payload);
  io.to(room).to('devices:all').emit('fall:detected', payload);

  if (alert) {
    io.to(room).to('devices:all').emit('alert:new', alert);
  }
};

/**
 * Broadcast new system or health alert
 * @param {String} deviceId
 * @param {Object} alert
 */
const emitAlert = (deviceId, alert) => {
  const io = getIO();
  if (!io) return;

  const normalizedDeviceId = String(deviceId || '').trim().toUpperCase();
  const room = `device:${normalizedDeviceId}`;

  io.to(room).to('devices:all').emit('alert:new', alert);
};

/**
 * Broadcast device connectivity/status changes
 * @param {String} deviceId
 * @param {Object} statusData
 */
const emitDeviceStatus = (deviceId, statusData) => {
  const io = getIO();
  if (!io) return;

  const normalizedDeviceId = String(deviceId || '').trim().toUpperCase();
  const room = `device:${normalizedDeviceId}`;

  io.to(room).to('devices:all').emit('device:status', {
    deviceId: normalizedDeviceId,
    ...statusData,
  });
  io.emit('device:status', {
    deviceId: normalizedDeviceId,
    ...statusData,
  });
};

module.exports = {
  emitSensorData,
  emitFallAlert,
  emitAlert,
  emitDeviceStatus,
};
