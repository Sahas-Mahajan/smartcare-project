const http = require('http');
const { io: ioClient } = require('socket.io-client');
const dotenv = require('dotenv');
const connectDB = require('../config/db');
const { app, server } = require('../server');
const sensorService = require('../services/sensorService');
const fallService = require('../services/fallService');
const mongoose = require('mongoose');

dotenv.config();

const runSocketTests = async () => {
  console.log('\n======================================================');
  console.log('🧪 Starting SmartCare Real-Time WebSocket Streaming Tests');
  console.log('======================================================\n');

  // 1. Check/Start test server if not listening
  const TEST_PORT = 5055;
  const testServer = http.createServer(app);
  const { initSocket } = require('../socket/socketServer');
  initSocket(testServer);

  await new Promise((resolve) => testServer.listen(TEST_PORT, resolve));
  console.log(`[Test Server] Listening on http://localhost:${TEST_PORT}`);

  // 2. Connect Socket.io client
  const clientSocket = ioClient(`http://localhost:${TEST_PORT}`, {
    transports: ['websocket'],
    reconnection: false,
  });

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Socket connection timed out')), 5000);
    clientSocket.on('connect', () => {
      clearTimeout(timer);
      console.log(`[Test Client] Connected with Socket ID: ${clientSocket.id}`);
      resolve();
    });
  });

  // 3. Join device room
  const targetDevice = 'ESP32-001';
  clientSocket.emit('join:device', targetDevice);

  // 4. Test Real-Time Vitals Streaming
  console.log('\n--- 1. Testing Zero-Delay Sensor Vitals Streaming ---');
  let vitalsReceived = false;
  let receivedVitalsData = null;

  clientSocket.on('sensor:data', (data) => {
    console.log(`[Socket Event Received: sensor:data] HR: ${data.heartRate} bpm, Lat: ${data.gps?.latitude}, Lng: ${data.gps?.longitude}`);
    vitalsReceived = true;
    receivedVitalsData = data;
  });

  const testTelemetryPayload = {
    deviceId: targetDevice,
    timestamp: new Date().toISOString(),
    heartRate: 78,
    accelerometer: { x: 0.12, y: -0.05, z: 9.78 },
    gyroscope: { x: 0.01, y: -0.02, z: 0.0 },
    gps: {
      latitude: 19.9975,
      longitude: 73.7898,
      speed: 1.2,
      satellites: 9,
      hdop: 1.0,
      fix: true,
    },
  };

  const startTime = Date.now();
  await sensorService.ingestSensorData(testTelemetryPayload);

  // Wait for socket packet
  await new Promise((resolve, reject) => {
    const checkInterval = setInterval(() => {
      if (vitalsReceived) {
        clearInterval(checkInterval);
        const latency = Date.now() - startTime;
        console.log(`✅ Sensor vitals received in ${latency}ms`);
        resolve();
      }
    }, 10);
    setTimeout(() => {
      clearInterval(checkInterval);
      if (!vitalsReceived) reject(new Error('Vitals streaming test failed: No event received'));
    }, 3000);
  });

  if (receivedVitalsData.heartRate !== 78) {
    throw new Error(`Expected HR 78, got ${receivedVitalsData.heartRate}`);
  }

  // 5. Test Real-Time Zero-Delay Fall Notification
  console.log('\n--- 2. Testing Zero-Delay Emergency Fall Alert ---');
  let fallAlertReceived = false;
  let receivedFallData = null;

  clientSocket.on('fall:alert', (data) => {
    console.log(`🚨 [Socket Event Received: fall:alert] Device: ${data.deviceId}, Severity: ${data.severity}, Impact: ${data.fallEvent?.impactMagnitude}g`);
    fallAlertReceived = true;
    receivedFallData = data;
  });

  const fallStartTime = Date.now();
  const fallResult = await fallService.createFallEvent({
    deviceId: targetDevice,
    severity: 'CRITICAL',
    confidence: 98,
    impactMagnitude: 3.85,
    orientationChange: 74,
    inactivityDetected: true,
    latitude: 19.9975,
    longitude: 73.7898,
    description: 'High velocity impact fall triggered during verification test',
  });

  // Wait for fall alert packet
  await new Promise((resolve, reject) => {
    const checkInterval = setInterval(() => {
      if (fallAlertReceived) {
        clearInterval(checkInterval);
        const latency = Date.now() - fallStartTime;
        console.log(`✅ Zero-delay fall alert received in ${latency}ms`);
        resolve();
      }
    }, 10);
    setTimeout(() => {
      clearInterval(checkInterval);
      if (!fallAlertReceived) reject(new Error('Fall notification test failed: No event received'));
    }, 3000);
  });

  if (receivedFallData.fallEvent.impactMagnitude !== 3.85) {
    throw new Error(`Expected impactMagnitude 3.85, got ${receivedFallData.fallEvent.impactMagnitude}`);
  }

  console.log('\n======================================================');
  console.log('🎉 ALL REAL-TIME WEBSOCKET STREAMING TESTS PASSED (100%)');
  console.log('======================================================\n');

  // Cleanup
  clientSocket.disconnect();
  await new Promise((resolve) => testServer.close(resolve));
  await mongoose.connection.close();
  process.exit(0);
};

runSocketTests().catch((err) => {
  console.error('\n❌ Test Error:', err);
  process.exit(1);
});
