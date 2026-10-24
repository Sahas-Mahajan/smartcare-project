const mongoose = require('mongoose');

const wifiStatusSchema = new mongoose.Schema(
  {
    connected: {
      type: Boolean,
      default: false,
    },
    ssid: {
      type: String,
      default: '',
      trim: true,
    },
    rssi: {
      type: Number,
      default: null,
    },
  },
  { _id: false }
);

const sensorStatusSchema = new mongoose.Schema(
  {
    heartRate: {
      type: String,
      enum: {
        values: ['OK', 'ERROR', 'DISCONNECTED', 'NOT_ATTACHED'],
        message: '{VALUE} is not a valid heart rate sensor status',
      },
      default: 'OK',
    },
    mpu6050: {
      type: String,
      enum: {
        values: ['OK', 'ERROR', 'DISCONNECTED'],
        message: '{VALUE} is not a valid MPU6050 sensor status',
      },
      default: 'OK',
    },
    gps: {
      type: String,
      enum: {
        values: ['OK', 'NO_FIX', 'ERROR', 'DISCONNECTED'],
        message: '{VALUE} is not a valid GPS sensor status',
      },
      default: 'DISCONNECTED',
    },
  },
  { _id: false }
);

const deviceSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: [true, 'Device ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, 'Device name is required'],
      trim: true,
      maxlength: [100, 'Device name cannot exceed 100 characters'],
    },
    status: {
      type: String,
      enum: {
        values: ['ONLINE', 'OFFLINE', 'MAINTENANCE'],
        message: '{VALUE} is not a valid device status',
      },
      default: 'OFFLINE',
    },
    lastSeen: {
      type: Date,
      default: null,
    },
    wifiStatus: {
      type: wifiStatusSchema,
      default: () => ({}),
    },
    sensorStatus: {
      type: sensorStatusSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    collection: 'devices',
  }
);

// Indexes
deviceSchema.index({ status: 1 });

const Device = mongoose.model('Device', deviceSchema);

module.exports = Device;
