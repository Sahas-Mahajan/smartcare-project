const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: [true, 'Device ID is required'],
      trim: true,
    },
    type: {
      type: String,
      required: [true, 'Alert type is required'],
      enum: {
        values: [
          'FALL',
          'HIGH_HEART_RATE',
          'LOW_HEART_RATE',
          'GPS_LOST',
          'DEVICE_OFFLINE',
        ],
        message: '{VALUE} is not a valid alert type',
      },
    },
    severity: {
      type: String,
      enum: {
        values: ['INFO', 'WARNING', 'CRITICAL'],
        message: '{VALUE} is not a valid alert severity',
      },
      default: 'INFO',
    },
    title: {
      type: String,
      required: [true, 'Alert title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    message: {
      type: String,
      required: [true, 'Alert message is required'],
      trim: true,
      maxlength: [500, 'Message cannot exceed 500 characters'],
    },
    read: {
      type: Boolean,
      default: false,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    relatedFallEvent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FallEvent',
      default: null,
    },
    emailNotification: {
      sent: {
        type: Boolean,
        default: false,
      },
      recipients: {
        type: [String],
        default: [],
      },
      timestamp: {
        type: Date,
        default: null,
      },
      error: {
        type: String,
        default: null,
      },
    },
  },
  {
    timestamps: true,
    collection: 'alerts',
  }
);

// Indexes
alertSchema.index({ deviceId: 1, timestamp: -1 });
alertSchema.index({ read: 1, severity: 1 });

const Alert = mongoose.model('Alert', alertSchema);

module.exports = Alert;
