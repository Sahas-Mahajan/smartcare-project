/**
 * SmartCare Active Caregiver & Family Registry
 * Tracks caregivers and family members who are currently logged in,
 * connected via WebSockets, and actively analyzing/monitoring a specific device.
 */

// Map of deviceId -> Map of socketId -> { userId, email, name, role, joinedAt }
const activeDeviceCaregivers = new Map();

// Map of socketId -> Set of deviceIds
const socketToDevices = new Map();

/**
 * Register a caregiver or family member actively viewing/analyzing a device
 * @param {String} deviceId
 * @param {Object} caregiverInfo { socketId, userId, email, name, role }
 */
const registerCaregiverAnalyzing = (deviceId, caregiverInfo) => {
  if (!deviceId || !caregiverInfo || !caregiverInfo.socketId) {
    return;
  }

  const normalizedDeviceId = String(deviceId).trim().toUpperCase();
  const socketId = caregiverInfo.socketId;

  if (!activeDeviceCaregivers.has(normalizedDeviceId)) {
    activeDeviceCaregivers.set(normalizedDeviceId, new Map());
  }

  const caregiversMap = activeDeviceCaregivers.get(normalizedDeviceId);
  caregiversMap.set(socketId, {
    socketId,
    userId: caregiverInfo.userId || null,
    email: caregiverInfo.email ? String(caregiverInfo.email).trim().toLowerCase() : null,
    name: caregiverInfo.name || 'Active Caregiver',
    role: caregiverInfo.role || 'caregiver',
    joinedAt: new Date(),
  });

  if (!socketToDevices.has(socketId)) {
    socketToDevices.set(socketId, new Set());
  }
  socketToDevices.get(socketId).add(normalizedDeviceId);

  if (caregiverInfo.email) {
    console.log(
      `[CaregiverRegistry] 👤 Logged-in Caregiver [${caregiverInfo.email}] (${caregiverInfo.role || 'caregiver'}) is now analyzing device [${normalizedDeviceId}]`
    );
  }
};

/**
 * Unregister a caregiver when they navigate away from a device
 * @param {String} socketId
 * @param {String} deviceId
 */
const unregisterCaregiverAnalyzing = (socketId, deviceId) => {
  if (!socketId || !deviceId) return;

  const normalizedDeviceId = String(deviceId).trim().toUpperCase();
  const caregiversMap = activeDeviceCaregivers.get(normalizedDeviceId);

  if (caregiversMap && caregiversMap.has(socketId)) {
    const info = caregiversMap.get(socketId);
    if (info?.email) {
      console.log(
        `[CaregiverRegistry] 👤 Caregiver [${info.email}] stopped analyzing device [${normalizedDeviceId}]`
      );
    }
    caregiversMap.delete(socketId);
    if (caregiversMap.size === 0) {
      activeDeviceCaregivers.delete(normalizedDeviceId);
    }
  }

  const devices = socketToDevices.get(socketId);
  if (devices) {
    devices.delete(normalizedDeviceId);
    if (devices.size === 0) {
      socketToDevices.delete(socketId);
    }
  }
};

/**
 * Unregister all device subscriptions for a disconnected socket
 * @param {String} socketId
 */
const unregisterSocket = (socketId) => {
  if (!socketId) return;

  const devices = socketToDevices.get(socketId);
  if (devices) {
    devices.forEach((deviceId) => {
      const caregiversMap = activeDeviceCaregivers.get(deviceId);
      if (caregiversMap) {
        caregiversMap.delete(socketId);
        if (caregiversMap.size === 0) {
          activeDeviceCaregivers.delete(deviceId);
        }
      }
    });
    socketToDevices.delete(socketId);
  }
};

/**
 * Get all email addresses of caregivers / family members currently logged in and analyzing a device
 * @param {String} deviceId
 * @returns {Array<String>} Array of distinct email addresses
 */
const getActiveAnalyzingCaregiverEmails = (deviceId) => {
  if (!deviceId) return [];
  const normalizedDeviceId = String(deviceId).trim().toUpperCase();
  const caregiversMap = activeDeviceCaregivers.get(normalizedDeviceId);

  if (!caregiversMap || caregiversMap.size === 0) {
    return [];
  }

  const emailSet = new Set();
  caregiversMap.forEach((info) => {
    if (info.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(info.email)) {
      emailSet.add(info.email);
    }
  });

  return Array.from(emailSet);
};

/**
 * Get detailed list of active caregivers analyzing a device
 * @param {String} deviceId
 * @returns {Array<Object>}
 */
const getActiveAnalyzingCaregivers = (deviceId) => {
  if (!deviceId) return [];
  const normalizedDeviceId = String(deviceId).trim().toUpperCase();
  const caregiversMap = activeDeviceCaregivers.get(normalizedDeviceId);

  if (!caregiversMap) return [];
  return Array.from(caregiversMap.values());
};

module.exports = {
  registerCaregiverAnalyzing,
  unregisterCaregiverAnalyzing,
  unregisterSocket,
  getActiveAnalyzingCaregiverEmails,
  getActiveAnalyzingCaregivers,
};
