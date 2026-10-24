const mongoose = require('mongoose');

const accelerometerSchema = new mongoose.Schema(
  {
    x: { type: Number, default: 0 },
    y: { type: Number, default: 0 },
    z: { type: Number, default: 9.81 },
    impactG: { type: Number, default: 1.0 },
  },
  { _id: false, strict: false }
);

const gyroscopeSchema = new mongoose.Schema(
  {
    x: { type: Number, default: 0 },
    y: { type: Number, default: 0 },
    z: { type: Number, default: 0 },
  },
  { _id: false, strict: false }
);

const gpsSchema = new mongoose.Schema(
  {
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    speed: { type: Number, default: null },
    satellites: { type: Number, default: null },
    hdop: { type: Number, default: null },
    fix: { type: Boolean, default: false },
    locationName: { type: String, default: null },
  },
  { _id: false, strict: false }
);

const sensorReadingSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: [true, 'Device ID is required'],
      trim: true,
    },
    status: {
      type: String,
      default: 'NORMAL',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    heartRate: {
      type: Number,
      default: null,
      min: [0, 'Heart rate cannot be negative'],
      max: [300, 'Heart rate exceeds plausible range'],
    },
    accelerometer: {
      type: accelerometerSchema,
      default: () => ({ x: 0, y: 0, z: 9.81, impactG: 1.0 }),
    },
    gyroscope: {
      type: gyroscopeSchema,
      default: () => ({ x: 0, y: 0, z: 0 }),
    },
    gps: {
      type: gpsSchema,
      default: () => ({
        latitude: null,
        longitude: null,
        speed: null,
        satellites: null,
        hdop: null,
        fix: false,
        locationName: null,
      }),
    },
  },
  {
    timestamps: false,
    collection: 'sensorReadings',
    strict: false,
  }
);

// Specific Indexes as required:
// 1. deviceId index
sensorReadingSchema.index({ deviceId: 1 });
// 2. timestamp index
sensorReadingSchema.index({ timestamp: -1 });
// 3. compound deviceId + timestamp index
sensorReadingSchema.index({ deviceId: 1, timestamp: -1 });

const SensorReading = mongoose.model('SensorReading', sensorReadingSchema);

module.exports = SensorReading;
