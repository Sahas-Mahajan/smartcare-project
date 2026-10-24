/**
 * SmartCare Phase 3 API Integration Test Suite
 * Tests all REST endpoints and sensor data ingestion against the running or local server
 */

const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../.env') });

const mongoose = require('mongoose');
const http = require('http');
const connectDB = require('../config/db');
const { app } = require('../server');
const Device = require('../models/Device');
const SensorReading = require('../models/SensorReading');
const FallEvent = require('../models/FallEvent');
const Alert = require('../models/Alert');

const PORT = 5055; // Dedicated test port

function makeRequest({ method = 'GET', path = '/', body = null, port = PORT }) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const options = {
      hostname: '127.0.0.1',
      port,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (payload) {
      req.write(payload);
    }
    req.end();
  });
}

async function runTests() {
  console.log('====================================================');
  console.log('  SmartCare Phase 3 - REST API & Sensor Ingestion Test');
  console.log('====================================================\n');

  let testServer;
  try {
    testServer = app.listen(PORT);
    console.log(`[Test Setup] Test server started on port ${PORT}`);

    // Allow connection to warm up
    await new Promise((r) => setTimeout(r, 1500));

    // Sample payload from requirements
    const samplePayload = {
      deviceId: 'ESP32-001',
      timestamp: new Date().toISOString(),
      heartRate: 78,
      accelerometer: {
        x: 0.12,
        y: -0.05,
        z: 9.81,
      },
      gyroscope: {
        x: 0.2,
        y: -0.1,
        z: 0.15,
      },
      gps: {
        latitude: 19.9975,
        longitude: 73.7898,
        speed: 0.5,
        satellites: 8,
        hdop: 1.2,
        fix: true,
      },
    };

    // TEST 1: POST /api/sensors/data (Valid sensor data ingestion)
    console.log('\n--- TEST 1: POST /api/sensors/data ---');
    const res1 = await makeRequest({
      method: 'POST',
      path: '/api/sensors/data',
      body: samplePayload,
    });
    console.log(`Status: ${res1.status}`);
    console.log('Response:', JSON.stringify(res1.body, null, 2));
    if (res1.status === 201 && res1.body.success === true && res1.body.data.deviceId === 'ESP32-001') {
      console.log('✓ TEST 1 PASSED: Sensor data successfully ingested');
    } else {
      throw new Error(`TEST 1 FAILED: Expected 201 Created, got ${res1.status}`);
    }

    // TEST 2: Verify in MongoDB directly
    console.log('\n--- TEST 2: Direct MongoDB Verification ---');
    const dbReading = await SensorReading.findById(res1.body.data._id);
    console.log('MongoDB Saved Reading:', {
      _id: dbReading._id,
      deviceId: dbReading.deviceId,
      heartRate: dbReading.heartRate,
      accelerometer: dbReading.accelerometer,
      gyroscope: dbReading.gyroscope,
      gps: dbReading.gps,
    });
    if (dbReading && dbReading.heartRate === 78 && dbReading.gps.latitude === 19.9975) {
      console.log('✓ TEST 2 PASSED: Reading verified in MongoDB');
    } else {
      throw new Error('TEST 2 FAILED: Reading not found or mismatch in MongoDB');
    }

    // TEST 3: Device lastSeen update verification
    console.log('\n--- TEST 3: Device lastSeen & Status Verification ---');
    const dbDevice = await Device.findOne({ deviceId: 'ESP32-001' });
    console.log('MongoDB Updated Device:', {
      deviceId: dbDevice.deviceId,
      name: dbDevice.name,
      status: dbDevice.status,
      lastSeen: dbDevice.lastSeen,
      sensorStatus: dbDevice.sensorStatus,
    });
    if (dbDevice && dbDevice.status === 'ONLINE' && dbDevice.lastSeen) {
      console.log('✓ TEST 3 PASSED: Device status is ONLINE and lastSeen updated');
    } else {
      throw new Error('TEST 3 FAILED: Device lastSeen not updated properly');
    }

    // TEST 4: GET /api/sensors/latest/:deviceId
    console.log('\n--- TEST 4: GET /api/sensors/latest/ESP32-001 ---');
    const res4 = await makeRequest({
      method: 'GET',
      path: '/api/sensors/latest/ESP32-001',
    });
    console.log(`Status: ${res4.status}`);
    console.log('Response:', JSON.stringify(res4.body, null, 2));
    if (res4.status === 200 && res4.body.success === true && res4.body.data.heartRate === 78) {
      console.log('✓ TEST 4 PASSED: GET latest returned current sensor reading');
    } else {
      throw new Error(`TEST 4 FAILED: Expected 200, got ${res4.status}`);
    }

    // TEST 5: GET /api/sensors/history/:deviceId (with pagination)
    console.log('\n--- TEST 5: GET /api/sensors/history/ESP32-001 ---');
    const res5 = await makeRequest({
      method: 'GET',
      path: '/api/sensors/history/ESP32-001?limit=10&page=1',
    });
    console.log(`Status: ${res5.status}`);
    console.log('Response Meta:', JSON.stringify(res5.body.meta, null, 2));
    console.log(`Readings Count: ${res5.body.data?.length}`);
    if (res5.status === 200 && res5.body.success === true && Array.isArray(res5.body.data)) {
      console.log('✓ TEST 5 PASSED: GET history returned paginated readings');
    } else {
      throw new Error(`TEST 5 FAILED: Expected 200, got ${res5.status}`);
    }

    // TEST 6: GET /api/devices
    console.log('\n--- TEST 6: GET /api/devices ---');
    const res6 = await makeRequest({
      method: 'GET',
      path: '/api/devices',
    });
    console.log(`Status: ${res6.status}`);
    console.log('Devices Found:', res6.body.meta?.count);
    if (res6.status === 200 && res6.body.success === true && Array.isArray(res6.body.data)) {
      console.log('✓ TEST 6 PASSED: GET /api/devices returned device list');
    } else {
      throw new Error(`TEST 6 FAILED: Expected 200, got ${res6.status}`);
    }

    // TEST 7: GET /api/devices/ESP32-001
    console.log('\n--- TEST 7: GET /api/devices/ESP32-001 ---');
    const res7 = await makeRequest({
      method: 'GET',
      path: '/api/devices/ESP32-001',
    });
    console.log(`Status: ${res7.status}`);
    console.log('Device Data:', JSON.stringify(res7.body.data, null, 2));
    if (res7.status === 200 && res7.body.success === true && res7.body.data.deviceId === 'ESP32-001') {
      console.log('✓ TEST 7 PASSED: GET /api/devices/ESP32-001 returned device');
    } else {
      throw new Error(`TEST 7 FAILED: Expected 200, got ${res7.status}`);
    }

    // Seed test Fall Event & Alert for verification
    const testFall = await FallEvent.create({
      deviceId: 'ESP32-001',
      status: 'DETECTED',
      severity: 'HIGH',
      confidence: 94.5,
      impactMagnitude: 3.42,
      orientationChange: 76.5,
      inactivityDetected: true,
      latitude: 19.9975,
      longitude: 73.7898,
      description: 'Automated test fall detection event',
    });

    const testAlert = await Alert.create({
      deviceId: 'ESP32-001',
      type: 'FALL',
      severity: 'CRITICAL',
      title: 'Fall Detected',
      message: 'High severity fall detected for device ESP32-001',
      read: false,
      relatedFallEvent: testFall._id,
    });

    // TEST 8: GET /api/falls/:deviceId
    console.log('\n--- TEST 8: GET /api/falls/ESP32-001 ---');
    const res8 = await makeRequest({
      method: 'GET',
      path: '/api/falls/ESP32-001',
    });
    console.log(`Status: ${res8.status}`);
    console.log('Falls Count:', res8.body.data?.length);
    if (res8.status === 200 && res8.body.success === true && res8.body.data.length > 0) {
      console.log('✓ TEST 8 PASSED: GET /api/falls/ESP32-001 returned falls');
    } else {
      throw new Error(`TEST 8 FAILED: Expected 200, got ${res8.status}`);
    }

    // TEST 9: GET /api/falls/:fallId
    console.log(`\n--- TEST 9: GET /api/falls/${testFall._id} ---`);
    const res9 = await makeRequest({
      method: 'GET',
      path: `/api/falls/${testFall._id}`,
    });
    console.log(`Status: ${res9.status}`);
    console.log('Fall Event Data:', JSON.stringify(res9.body.data, null, 2));
    if (res9.status === 200 && res9.body.success === true && res9.body.data._id === testFall._id.toString()) {
      console.log('✓ TEST 9 PASSED: GET /api/falls/:fallId returned single fall event');
    } else {
      throw new Error(`TEST 9 FAILED: Expected 200, got ${res9.status}`);
    }

    // TEST 10: GET /api/alerts/:deviceId
    console.log('\n--- TEST 10: GET /api/alerts/ESP32-001 ---');
    const res10 = await makeRequest({
      method: 'GET',
      path: '/api/alerts/ESP32-001',
    });
    console.log(`Status: ${res10.status}`);
    console.log('Alerts Count:', res10.body.data?.length);
    console.log('Unread Count:', res10.body.meta?.unreadCount);
    if (res10.status === 200 && res10.body.success === true && res10.body.data.length > 0) {
      console.log('✓ TEST 10 PASSED: GET /api/alerts/ESP32-001 returned alerts');
    } else {
      throw new Error(`TEST 10 FAILED: Expected 200, got ${res10.status}`);
    }

    // TEST 11: PUT /api/alerts/:alertId/read
    console.log(`\n--- TEST 11: PUT /api/alerts/${testAlert._id}/read ---`);
    const res11 = await makeRequest({
      method: 'PUT',
      path: `/api/alerts/${testAlert._id}/read`,
    });
    console.log(`Status: ${res11.status}`);
    console.log('Updated Alert Read Status:', res11.body.data?.read);
    if (res11.status === 200 && res11.body.success === true && res11.body.data.read === true) {
      console.log('✓ TEST 11 PASSED: PUT /api/alerts/:alertId/read marked alert as read');
    } else {
      throw new Error(`TEST 11 FAILED: Expected 200, got ${res11.status}`);
    }

    // TEST 12: Validation Error Handling - POST /api/sensors/data without deviceId
    console.log('\n--- TEST 12: Validation Error - Missing deviceId ---');
    const res12 = await makeRequest({
      method: 'POST',
      path: '/api/sensors/data',
      body: { heartRate: 80 },
    });
    console.log(`Status: ${res12.status}`);
    console.log('Error Response:', JSON.stringify(res12.body, null, 2));
    if (res12.status === 400 && res12.body.success === false && res12.body.errors?.length > 0) {
      console.log('✓ TEST 12 PASSED: Correctly rejected payload missing deviceId with 400 Bad Request');
    } else {
      throw new Error(`TEST 12 FAILED: Expected 400, got ${res12.status}`);
    }

    // TEST 13: Partial Sensor Ingestion (Optional fields omitted)
    console.log('\n--- TEST 13: Partial Sensor Payload (Missing GPS/Gyro) ---');
    const res13 = await makeRequest({
      method: 'POST',
      path: '/api/sensors/data',
      body: {
        deviceId: 'ESP32-001',
        heartRate: 75,
      },
    });
    console.log(`Status: ${res13.status}`);
    if (res13.status === 201 && res13.body.success === true) {
      console.log('✓ TEST 13 PASSED: Accepted partial sensor payload smoothly');
    } else {
      throw new Error(`TEST 13 FAILED: Expected 201, got ${res13.status}`);
    }

    console.log('\n====================================================');
    console.log('  ALL 13 PHASE 3 TESTS PASSED SUCCESSFULLY! (100%)');
    console.log('====================================================\n');
  } catch (error) {
    console.error('\n❌ TEST RUN FAILED:', error.message);
    process.exitCode = 1;
  } finally {
    if (testServer) {
      testServer.close();
    }
    // Disconnect mongoose
    await mongoose.disconnect();
    process.exit(process.exitCode || 0);
  }
}

runTests();
