// Centralized mock data repository for SmartCare frontend

export const currentUser = {
  name: "John Doe",
  role: "Caregiver",
  email: "john.doe@smartcare.io",
  avatarUrl: null,
};

export const activeDevice = {
  id: "SmartCare_C3_01",
  name: "Hardware Monitoring Unit 1",
  status: "Online",
  lastSeen: "2 min ago",
  battery: null, // As per hardware specifications, no fake battery
  sensors: {
    mpu6050: { name: "MPU6050 (Motion & Gyro)", status: "Connected" },
    pulseSensor: { name: "PulseSensor (Heart Rate)", status: "Connected" },
    gps: { name: "GY-NEO6M (GPS Module)", status: "Connected" },
  }
};

export const currentMetrics = {
  heartRate: {
    value: 78,
    unit: "BPM",
    status: "Normal",
    stateColor: "success",
    timestamp: "Just now",
  },
  fallStatus: {
    value: "SAFE",
    statusText: "No recent fall",
    stateColor: "success",
    lastChecked: "10:32 AM",
  },
  deviceStatus: {
    value: "ONLINE",
    statusText: "Last seen 2 min ago",
    stateColor: "success",
  },
  gpsStatus: {
    value: "FIX",
    statusText: "8 satellites",
    stateColor: "success",
  },
};

export const gpsData = {
  latitude: 19.9975,
  longitude: 73.7898,
  speed: "0.5 km/h",
  satellites: 8,
  hdop: 1.2,
  fix: "Yes",
  signalStatus: "Signal good",
  address: "Nashik, Maharashtra, India",
  timestamp: "10:32:25 AM",
};

export const motionData = {
  state: "Stable",
  accelerometer: {
    x: 0.12,
    y: -0.05,
    z: 9.81,
    unit: "m/s²",
  },
  gyroscope: {
    x: 0.28,
    y: -0.13,
    z: 0.15,
    unit: "°/s",
  }
};

export const fallCalibrationSettings = {
  freeFallThreshold: 0.5,
  impactThreshold: 1.4,
  orientationChange: 50,
  inactivityTime: 5,
};

export const notificationPreferences = {
  fallAlerts: true,
  highHeartRate: true,
  gpsLost: true,
  deviceOffline: true,
};

// PulseSensor Heart Rate historical timeseries
export const heartRateTimeSeries = {
  Live: {
    labels: ["10:00", "10:05", "10:10", "10:15", "10:20", "10:25", "10:30"],
    data: [72, 75, 78, 74, 80, 76, 78],
  },
  "1H": {
    labels: ["09:30", "09:40", "09:50", "10:00", "10:10", "10:20", "10:30"],
    data: [70, 74, 76, 78, 73, 75, 78],
  },
  "6H": {
    labels: ["04:30", "05:30", "06:30", "07:30", "08:30", "09:30", "10:30"],
    data: [68, 65, 72, 76, 81, 74, 78],
  },
  "24H": {
    labels: ["12:00", "16:00", "20:00", "00:00", "04:00", "08:00", "12:00"],
    data: [75, 79, 72, 62, 64, 76, 78],
  },
};

// Accelerometer timeseries (3-axis)
export const accelerometerTimeSeries = {
  labels: ["10:00", "10:05", "10:10", "10:15", "10:20", "10:25", "10:30"],
  x: [0.10, 0.14, 0.12, 0.15, 0.11, 0.13, 0.12],
  y: [-0.04, -0.06, -0.05, -0.08, -0.03, -0.05, -0.05],
  z: [9.80, 9.82, 9.81, 9.79, 9.83, 9.81, 9.81],
};

// Gyroscope timeseries (3-axis)
export const gyroscopeTimeSeries = {
  labels: ["10:00", "10:05", "10:10", "10:15", "10:20", "10:25", "10:30"],
  x: [0.25, 0.30, 0.28, 0.32, 0.27, 0.29, 0.28],
  y: [-0.10, -0.15, -0.13, -0.18, -0.12, -0.14, -0.13],
  z: [0.12, 0.18, 0.15, 0.14, 0.16, 0.17, 0.15],
};

// History table entries
export const sensorHistoryData = [
  {
    id: "hist-1",
    timestamp: "10:30:25",
    date: "2025-04-18",
    heartRate: 78,
    accel: "0.12 / -0.05 / 9.81",
    gyro: "0.28 / -0.13 / 0.15",
    gps: "19.9975 / 73.7898",
    status: "Normal",
  },
  {
    id: "hist-2",
    timestamp: "10:29:25",
    date: "2025-04-18",
    heartRate: 76,
    accel: "0.10 / -0.03 / 9.80",
    gyro: "0.21 / -0.10 / 0.12",
    gps: "19.9974 / 73.7896",
    status: "Normal",
  },
  {
    id: "hist-3",
    timestamp: "10:28:25",
    date: "2025-04-18",
    heartRate: 80,
    accel: "0.15 / -0.08 / 9.82",
    gyro: "0.22 / -0.12 / 0.18",
    gps: "19.9973 / 73.7894",
    status: "Normal",
  },
  {
    id: "hist-4",
    timestamp: "10:27:25",
    date: "2025-04-18",
    heartRate: 77,
    accel: "0.11 / -0.06 / 9.79",
    gyro: "0.19 / -0.09 / 0.14",
    gps: "19.9972 / 73.7891",
    status: "Normal",
  },
  {
    id: "hist-5",
    timestamp: "10:26:25",
    date: "2025-04-18",
    heartRate: 75,
    accel: "0.09 / -0.04 / 9.78",
    gyro: "0.16 / -0.07 / 0.10",
    gps: "19.9971 / 73.7889",
    status: "Normal",
  },
  {
    id: "hist-6",
    timestamp: "10:25:25",
    date: "2025-04-18",
    heartRate: 74,
    accel: "0.13 / -0.05 / 9.80",
    gyro: "0.24 / -0.11 / 0.13",
    gps: "19.9970 / 73.7888",
    status: "Normal",
  },
  {
    id: "hist-7",
    timestamp: "10:24:25",
    date: "2025-04-18",
    heartRate: 79,
    accel: "0.14 / -0.07 / 9.81",
    gyro: "0.25 / -0.12 / 0.16",
    gps: "19.9969 / 73.7885",
    status: "Normal",
  }
];

// System alerts list
export const systemAlerts = [
  {
    id: "alt-1",
    type: "fall",
    title: "Fall Detected",
    message: "A possible fall event has been detected.",
    time: "10:32 AM",
    date: "Today",
    severity: "danger",
    read: false,
    location: "19.9975, 73.7898",
    deviceId: "ESP32-001",
  },
  {
    id: "alt-2",
    type: "heart_rate",
    title: "High Heart Rate",
    message: "Heart rate is above normal range (118 BPM).",
    time: "09:45 AM",
    date: "Today",
    severity: "warning",
    read: true,
    location: "19.9974, 73.7896",
    deviceId: "ESP32-001",
  },
  {
    id: "alt-3",
    type: "gps",
    title: "GPS Lost",
    message: "GPS signal lost. Last known location will be used.",
    time: "08:22 AM",
    date: "Today",
    severity: "info",
    read: true,
    location: "19.9972, 73.7891",
    deviceId: "ESP32-001",
  },
  {
    id: "alt-4",
    type: "device",
    title: "Device Offline",
    message: "Device has been offline for more than 5 minutes.",
    time: "Yesterday",
    date: "Yesterday",
    severity: "muted",
    read: true,
    location: "N/A",
    deviceId: "ESP32-001",
  },
  {
    id: "alt-5",
    type: "heart_rate",
    title: "Low Heart Rate",
    message: "Heart rate is below normal range (58 BPM).",
    time: "Yesterday",
    date: "Yesterday",
    severity: "warning",
    read: true,
    location: "19.9970, 73.7888",
    deviceId: "ESP32-001",
  },
];

// Fall event records
export const fallEvents = [
  // Empty by default to showcase "No fall events found" empty state matching reference,
  // or can contain mock events when tested
];
