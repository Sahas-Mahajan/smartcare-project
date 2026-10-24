const Device = require('../models/Device');

const normalizeDeviceStatus = (device) => {
  if (!device) return null;
  const devObj = device.toObject ? device.toObject() : { ...device };
  const OFFLINE_THRESHOLD_MS = 60 * 1000; // 60 seconds
  const isRecent = devObj.lastSeen && (Date.now() - new Date(devObj.lastSeen).getTime() < OFFLINE_THRESHOLD_MS);

  if (!isRecent) {
    devObj.status = 'OFFLINE';
    devObj.sensorStatus = {
      heartRate: 'DISCONNECTED',
      mpu6050: 'DISCONNECTED',
      gps: 'DISCONNECTED',
    };
  }
  return devObj;
};

/**
 * Fetch all registered devices
 */
const getAllDevices = async () => {
  const devices = await Device.find().sort({ updatedAt: -1 });
  return devices.map(normalizeDeviceStatus);
};

/**
 * Fetch a single device by its deviceId
 * @param {String} deviceId
 */
const getDeviceById = async (deviceId) => {
  if (!deviceId) return null;
  const device = await Device.findOne({
    deviceId: { $regex: new RegExp(`^${deviceId.trim()}$`, 'i') },
  });
  return normalizeDeviceStatus(device);
};

/**
 * Update device online status, lastSeen timestamp, and upsert if not exists
 * @param {String} deviceId
 * @param {Date|String} timestamp
 * @param {Object} sensorData
 */
const updateDeviceActivity = async (deviceId, timestamp = new Date(), sensorData = {}) => {
  const normalizedDeviceId = deviceId.trim().toUpperCase();
  const eventTime = timestamp ? new Date(timestamp) : new Date();

  // Determine sensor status updates based on provided fields
  const sensorStatusUpdates = {};
  if (sensorData.heartRate !== undefined && sensorData.heartRate !== null) {
    sensorStatusUpdates['sensorStatus.heartRate'] = 'OK';
  }
  if (sensorData.accelerometer || sensorData.gyroscope) {
    sensorStatusUpdates['sensorStatus.mpu6050'] = 'OK';
  }
  if (sensorData.gps) {
    sensorStatusUpdates['sensorStatus.gps'] = sensorData.gps.fix ? 'OK' : 'NO_FIX';
  }

  const updateFields = {
    status: 'ONLINE',
    lastSeen: eventTime,
    ...sensorStatusUpdates,
  };

  const mongoose = require('mongoose');
  if (mongoose.connection.readyState !== 1) {
    return null;
  }

  const device = await Device.findOneAndUpdate(
    { deviceId: normalizedDeviceId },
    {
      $set: updateFields,
      $setOnInsert: {
        name: `SmartCare Device (${normalizedDeviceId})`,
        wifiStatus: { connected: true, ssid: '', rssi: null },
      },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    }
  );

  return device;
};

module.exports = {
  getAllDevices,
  getDeviceById,
  updateDeviceActivity,
};
