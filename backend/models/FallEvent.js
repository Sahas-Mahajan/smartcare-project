const mongoose = require('mongoose');

const fallEventSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: [true, 'Device ID is required'],
      trim: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: {
        values: ['DETECTED', 'ACKNOWLEDGED', 'RESOLVED'],
        message: '{VALUE} is not a valid fall status',
      },
      default: 'DETECTED',
    },
    severity: {
      type: String,
      enum: {
        values: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
        message: '{VALUE} is not a valid fall severity level',
      },
      default: 'MEDIUM',
    },
    // Configurable thresholds/parameters for calibration in later phases
    // Note: Non-medical grade estimation algorithm
    confidence: {
      type: Number,
      min: [0, 'Confidence cannot be less than 0'],
      max: [100, 'Confidence cannot exceed 100'],
      default: null,
    },
    impactMagnitude: {
      type: Number,
      default: null, // Total acceleration vector magnitude (g or m/s²)
    },
    orientationChange: {
      type: Number,
      default: null, // Angular orientation tilt change in degrees
    },
    inactivityDetected: {
      type: Boolean,
      default: false,
    },
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
    collection: 'fallEvents',
  }
);

// Indexes
fallEventSchema.index({ deviceId: 1, timestamp: -1 });
fallEventSchema.index({ status: 1, severity: 1 });

const FallEvent = mongoose.model('FallEvent', fallEventSchema);

module.exports = FallEvent;
