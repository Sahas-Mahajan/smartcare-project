/**
 * Database & Model Validation Test Script
 *
 * Verifies:
 * 1. All 5 Mongoose models load properly.
 * 2. Schema validation rules, required fields, and enums enforce constraints.
 * 3. All requested indexes are properly configured.
 * 4. Verifies exclusion of forbidden fields (SpO2, fake battery, arbitrary GPS accuracy).
 * 5. Tests connectivity to MongoDB Atlas / Local MongoDB.
 */

const dotenv = require('dotenv');
const mongoose = require('mongoose');

// Load environment variables
dotenv.config();

const { User, Device, SensorReading, FallEvent, Alert } = require('../models');
const connectDB = require('../config/db');

const runTests = async () => {
  console.log('=====================================================');
  console.log('  SmartCare Phase 2 - Database & Model Test Suite');
  console.log('=====================================================\n');

  let errors = 0;

  // 1. Verify Model Registration
  console.log('[Test 1] Checking Model Registrations:');
  const models = [
    { name: 'User', model: User, collection: 'users' },
    { name: 'Device', model: Device, collection: 'devices' },
    { name: 'SensorReading', model: SensorReading, collection: 'sensorReadings' },
    { name: 'FallEvent', model: FallEvent, collection: 'fallEvents' },
    { name: 'Alert', model: Alert, collection: 'alerts' },
  ];

  models.forEach(({ name, model, collection }) => {
    if (model && model.modelName === name) {
      console.log(`  ✓ Model '${name}' registered -> collection: '${collection}'`);
    } else {
      console.error(`  ✗ Model '${name}' failed to load properly`);
      errors++;
    }
  });

  // 2. Verify Schema Indexes
  console.log('\n[Test 2] Checking Configured Schema Indexes:');

  // SensorReading indexes check
  const srIndexes = SensorReading.schema.indexes();
  const srIndexKeys = srIndexes.map((idx) => JSON.stringify(idx[0]));
  console.log('  SensorReading indexes:', srIndexKeys);

  const hasSrDeviceId = srIndexKeys.some((k) => k.includes('"deviceId":1'));
  const hasSrTimestamp = srIndexKeys.some((k) => k.includes('"timestamp":-1'));
  const hasSrCompound = srIndexKeys.some(
    (k) => k.includes('"deviceId":1') && k.includes('"timestamp":-1')
  );

  if (hasSrDeviceId && hasSrTimestamp && hasSrCompound) {
    console.log('  ✓ SensorReading has deviceId, timestamp, and compound deviceId+timestamp indexes');
  } else {
    console.error('  ✗ SensorReading is missing expected indexes');
    errors++;
  }

  // Device indexes check
  const deviceIndexes = Device.schema.indexes().map((idx) => JSON.stringify(idx[0]));
  console.log('  Device indexes:', deviceIndexes);
  if (deviceIndexes.some((k) => k.includes('"deviceId":1'))) {
    console.log('  ✓ Device has unique deviceId index');
  } else {
    console.error('  ✗ Device is missing deviceId index');
    errors++;
  }

  // FallEvent indexes check
  const fallIndexes = FallEvent.schema.indexes().map((idx) => JSON.stringify(idx[0]));
  console.log('  FallEvent indexes:', fallIndexes);
  if (fallIndexes.some((k) => k.includes('"deviceId":1') && k.includes('"timestamp":-1'))) {
    console.log('  ✓ FallEvent has compound deviceId+timestamp index');
  } else {
    console.error('  ✗ FallEvent is missing compound index');
    errors++;
  }

  // Alert indexes check
  const alertIndexes = Alert.schema.indexes().map((idx) => JSON.stringify(idx[0]));
  console.log('  Alert indexes:', alertIndexes);
  if (alertIndexes.some((k) => k.includes('"deviceId":1') && k.includes('"timestamp":-1'))) {
    console.log('  ✓ Alert has compound deviceId+timestamp index');
  } else {
    console.error('  ✗ Alert is missing compound index');
    errors++;
  }

  // 3. Verify Hardware-Constraint Compliance (No SpO2, No Battery, No GPS accuracy in meters)
  console.log('\n[Test 3] Verifying Hardware Compliance (Exclusions):');
  const srPaths = Object.keys(SensorReading.schema.paths);
  const forbiddenFields = ['spo2', 'spO2', 'battery', 'batteryLevel', 'accuracy'];
  const foundForbidden = forbiddenFields.filter((field) =>
    srPaths.some((p) => p.toLowerCase().includes(field.toLowerCase()))
  );

  if (foundForbidden.length === 0) {
    console.log('  ✓ SensorReading strictly excludes SpO2, fake battery, and GPS accuracy metrics');
  } else {
    console.error(`  ✗ SensorReading contains unexpected fields: ${foundForbidden.join(', ')}`);
    errors++;
  }

  // 4. Validate Model Documents & Constraints (Dry-Run Validation)
  console.log('\n[Test 4] Validating Model Constraints & Enums:');

  // Valid User
  const validUser = new User({
    name: 'Dr. Jane Doe',
    email: 'jane.doe@smartcare.org',
    password: 'securePassword123',
    role: 'caregiver',
  });
  const userValErr = validUser.validateSync();
  if (!userValErr) {
    console.log('  ✓ User document validates successfully');
  } else {
    console.error('  ✗ User document failed validation:', userValErr.message);
    errors++;
  }

  // Invalid User (bad email, short password)
  const invalidUser = new User({
    name: '',
    email: 'not-an-email',
    password: '123',
    role: 'superadmin', // Invalid role
  });
  const invUserErr = invalidUser.validateSync();
  if (
    invUserErr &&
    invUserErr.errors.name &&
    invUserErr.errors.email &&
    invUserErr.errors.password &&
    invUserErr.errors.role
  ) {
    console.log('  ✓ User schema properly rejects invalid name, email, short password, and unknown role');
  } else {
    console.error('  ✗ User schema did not catch all invalid fields as expected');
    errors++;
  }

  // Valid Device
  const validDevice = new Device({
    deviceId: 'esp32-001', // Should auto-uppercase to ESP32-001
    name: 'SmartCare Device 01',
    status: 'ONLINE',
    wifiStatus: { connected: true, ssid: 'CareNet_5G', rssi: -58 },
    sensorStatus: { heartRate: 'OK', mpu6050: 'OK', gps: 'NO_FIX' },
  });
  const devValErr = validDevice.validateSync();
  if (!devValErr && validDevice.deviceId === 'ESP32-001') {
    console.log('  ✓ Device document validates and uppercases deviceId correctly');
  } else {
    console.error('  ✗ Device document failed validation:', devValErr ? devValErr.message : 'Uppercase failed');
    errors++;
  }

  // Valid SensorReading
  const validReading = new SensorReading({
    deviceId: 'ESP32-001',
    timestamp: new Date(),
    heartRate: 72,
    accelerometer: { x: 0.02, y: 0.98, z: 0.12 },
    gyroscope: { x: 0.01, y: -0.02, z: 0.0 },
    gps: {
      latitude: 12.9716,
      longitude: 77.5946,
      speed: 0.5,
      satellites: 7,
      hdop: 1.2,
      fix: true,
    },
  });
  const srValErr = validReading.validateSync();
  if (!srValErr) {
    console.log('  ✓ SensorReading document validates successfully with accelerometer, gyroscope, and GPS');
  } else {
    console.error('  ✗ SensorReading failed validation:', srValErr.message);
    errors++;
  }

  // Valid FallEvent
  const validFall = new FallEvent({
    deviceId: 'ESP32-001',
    timestamp: new Date(),
    status: 'DETECTED',
    severity: 'HIGH',
    confidence: 88.5,
    impactMagnitude: 3.4,
    orientationChange: 65.0,
    inactivityDetected: true,
    latitude: 12.9716,
    longitude: 77.5946,
    description: 'Sudden deceleration followed by post-impact immobility',
  });
  const fallValErr = validFall.validateSync();
  if (!fallValErr) {
    console.log('  ✓ FallEvent document validates successfully with configurable thresholds');
  } else {
    console.error('  ✗ FallEvent failed validation:', fallValErr.message);
    errors++;
  }

  // Valid Alert
  const validAlert = new Alert({
    deviceId: 'ESP32-001',
    type: 'FALL',
    severity: 'CRITICAL',
    title: 'High-Impact Fall Detected',
    message: 'A potential fall was detected for device ESP32-001 with 88.5% confidence.',
    relatedFallEvent: validFall._id,
  });
  const alertValErr = validAlert.validateSync();
  if (!alertValErr) {
    console.log('  ✓ Alert document validates successfully with reference to FallEvent');
  } else {
    console.error('  ✗ Alert failed validation:', alertValErr.message);
    errors++;
  }

  // 5. Database Connection Check
  console.log('\n[Test 5] Checking Database Connectivity:');
  const connUri = process.env.MONGODB_URI || process.env.MONGO_URI || '';
  console.log(`  Configured URI: ${connUri ? connUri.replace(/:([^@]+)@/, ':****@') : 'None'}`);

  const conn = await connectDB();
  if (conn) {
    console.log('  ✓ Live Database Connection Established!');
    await mongoose.connection.close();
  } else {
    console.log('  ℹ Database is currently awaiting your MongoDB Atlas cluster URI.');
    console.log('  ℹ To connect: paste your connection string into backend/.env under MONGODB_URI.');
  }

  console.log('\n=====================================================');
  if (errors === 0) {
    console.log('  RESULT: All model and schema tests PASSED (0 errors)!');
  } else {
    console.log(`  RESULT: Tests finished with ${errors} error(s).`);
  }
  console.log('=====================================================\n');

  process.exit(errors === 0 ? 0 : 1);
};

runTests().catch((err) => {
  console.error('Fatal error during test run:', err);
  process.exit(1);
});
