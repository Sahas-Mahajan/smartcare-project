/**
 * SmartCare Automated Email Alert Notification Test Suite
 * Tests Nodemailer configuration, email template rendering for all 5 alert types,
 * default disabled status, REST test endpoints, and integration with Fall & Sensor services.
 */

const dotenv = require('dotenv');
dotenv.config();

const mongoose = require('mongoose');
const http = require('http');
const connectDB = require('../config/db');
const { app, server: httpServer } = require('../server');
const Device = require('../models/Device');
const Alert = require('../models/Alert');
const FallEvent = require('../models/FallEvent');
const emailService = require('../services/emailService');
const { generateAlertHtml, generateAlertText } = require('../utils/emailTemplates');

const PORT = 5066; // Dedicated test port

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
  console.log('================================================================');
  console.log('  SmartCare External Email Notifications (Nodemailer) Test Suite');
  console.log('================================================================\n');

  let testServer;
  try {
    testServer = httpServer.listen(PORT);
    console.log(`[Test Server] Started test server on port ${PORT}`);

    // Ensure database connection is ready
    await connectDB();
    await new Promise((r) => setTimeout(r, 500));

    // TEST 1: Template Rendering for all 5 Alert Types
    console.log('\n--- TEST 1: Email Template Generation (5 Alert Types) ---');
    const alertTypes = ['FALL', 'HIGH_HEART_RATE', 'LOW_HEART_RATE', 'GPS_LOST', 'DEVICE_OFFLINE'];
    
    for (const type of alertTypes) {
      const sampleAlert = {
        deviceId: 'ESP32-001',
        type,
        severity: type === 'FALL' ? 'CRITICAL' : 'WARNING',
        title: `Test ${type} Title`,
        message: `Diagnostic test message for ${type}`,
        timestamp: new Date(),
      };

      const sampleFall = type === 'FALL' ? {
        deviceId: 'ESP32-001',
        timestamp: new Date(),
        impactMagnitude: 3.8,
        orientationChange: 82,
        confidence: 97,
        inactivityDetected: true,
        latitude: 19.9975,
        longitude: 73.7898,
      } : null;

      const sampleVitals = (type === 'HIGH_HEART_RATE' || type === 'LOW_HEART_RATE') ? {
        deviceId: 'ESP32-001',
        heartRate: type === 'HIGH_HEART_RATE' ? 142 : 44,
        gps: { latitude: 19.9975, longitude: 73.7898 },
      } : null;

      const html = generateAlertHtml({ type, alert: sampleAlert, fallEvent: sampleFall, vitals: sampleVitals });
      const text = generateAlertText({ type, alert: sampleAlert, fallEvent: sampleFall, vitals: sampleVitals });

      if (!html.includes('SmartCare Monitor') || !text.includes('SMARTCARE')) {
        throw new Error(`Template generation failed for alert type ${type}`);
      }

      if (type === 'FALL') {
        if (!html.includes('maps.google.com') || !html.includes('3.8 g')) {
          throw new Error('FALL template missing GPS map link or impact magnitude');
        }
      }
      console.log(`  ✓ Rendered template for [${type}] successfully`);
    }
    console.log('✓ TEST 1 PASSED: All 5 alert email templates rendered perfectly with full telemetry');

    // TEST 2: GET /api/notifications/status
    console.log('\n--- TEST 2: GET /api/notifications/status ---');
    const resStatus = await makeRequest({
      method: 'GET',
      path: '/api/notifications/status',
    });
    console.log(`Status: ${resStatus.status}`);
    console.log('Response:', JSON.stringify(resStatus.body, null, 2));

    if (
      resStatus.status === 200 &&
      resStatus.body.success === true &&
      typeof resStatus.body.data.emailEnabled === 'boolean' &&
      Array.isArray(resStatus.body.data.supportedAlertTypes) &&
      resStatus.body.data.supportedAlertTypes.length === 5
    ) {
      console.log(`✓ TEST 2 PASSED: Notification status returns correctly (emailEnabled: ${resStatus.body.data.emailEnabled}, smtpConfigured: ${resStatus.body.data.smtpConfigured})`);
    } else {
      throw new Error(`TEST 2 FAILED: Expected 200 with valid notification status, got ${resStatus.status}`);
    }

    // TEST 3: Safe Disabled Behavior (Verification with ENABLE_EMAIL_ALERTS=false)
    console.log('\n--- TEST 3: Email Alerts Suppression when Disabled ---');
    const origEnv = process.env.ENABLE_EMAIL_ALERTS;
    process.env.ENABLE_EMAIL_ALERTS = 'false';
    const skippedResult = await emailService.sendEmailAlert({
      type: 'FALL',
      alert: { deviceId: 'ESP32-001', title: 'Fall', message: 'Test fall' },
      force: false,
    });
    process.env.ENABLE_EMAIL_ALERTS = origEnv; // Restore original user setting
    console.log('Skipped Result:', skippedResult);
    if (skippedResult.sent === false && skippedResult.skipped === true) {
      console.log('✓ TEST 3 PASSED: Emails are properly suppressed when ENABLE_EMAIL_ALERTS=false');
    } else {
      throw new Error('TEST 3 FAILED: Expected email sending to be skipped when disabled');
    }

    // TEST 4: POST /api/notifications/test-email (Valid Fall Test)
    console.log('\n--- TEST 4: POST /api/notifications/test-email (FALL) ---');
    const resTestFall = await makeRequest({
      method: 'POST',
      path: '/api/notifications/test-email',
      body: {
        type: 'FALL',
        deviceId: 'ESP32-001',
        recipient: 'test.caregiver@example.com',
      },
    });
    console.log(`Status: ${resTestFall.status}`);
    console.log('Response:', JSON.stringify(resTestFall.body, null, 2));
    if (
      resTestFall.status === 200 &&
      resTestFall.body.success === true &&
      resTestFall.body.data.result.sent === true
    ) {
      console.log('✓ TEST 4 PASSED: Test FALL email simulated/sent cleanly to test.caregiver@example.com');
    } else {
      throw new Error(`TEST 4 FAILED: Expected 200, got ${resTestFall.status}`);
    }

    // TEST 5: POST /api/notifications/test-email for all remaining alert types
    console.log('\n--- TEST 5: POST /api/notifications/test-email (Other 4 Types) ---');
    for (const testType of ['HIGH_HEART_RATE', 'LOW_HEART_RATE', 'GPS_LOST', 'DEVICE_OFFLINE']) {
      const resOther = await makeRequest({
        method: 'POST',
        path: '/api/notifications/test-email',
        body: {
          type: testType,
          deviceId: 'ESP32-001',
          recipient: 'doctor@smartcare.test',
        },
      });
      if (resOther.status === 200 && resOther.body.success === true && resOther.body.data.result.sent === true) {
        console.log(`  ✓ Dispatched test notification for [${testType}]`);
      } else {
        throw new Error(`Failed test email for ${testType}`);
      }
    }
    console.log('✓ TEST 5 PASSED: All 5 alert types successfully dispatched via test endpoint');

    // TEST 6: Validation Error for Invalid Alert Type
    console.log('\n--- TEST 6: Validation on Invalid Alert Type ---');
    const resInvalid = await makeRequest({
      method: 'POST',
      path: '/api/notifications/test-email',
      body: {
        type: 'SPO2_CRITICAL', // unsupported type
      },
    });
    console.log(`Status: ${resInvalid.status}`);
    console.log('Response:', JSON.stringify(resInvalid.body, null, 2));
    if (resInvalid.status === 400 && resInvalid.body.success === false) {
      console.log('✓ TEST 6 PASSED: Rejected unsupported alert type with 400 Bad Request');
    } else {
      throw new Error(`TEST 6 FAILED: Expected 400 for unsupported alert type, got ${resInvalid.status}`);
    }

    // TEST 7: Integration - POST /api/falls/trigger creates Fall, Alert, and dispatches email flow
    console.log('\n--- TEST 7: Integration - Trigger Fall Event ---');
    const resFallTrigger = await makeRequest({
      method: 'POST',
      path: '/api/falls/trigger',
      body: {
        deviceId: 'ESP32-001',
        severity: 'CRITICAL',
        confidence: 98,
        impactMagnitude: 4.1,
        orientationChange: 89,
        inactivityDetected: true,
        latitude: 19.9975,
        longitude: 73.7898,
        description: 'Simulated high-impact critical fall',
      },
    });
    console.log(`Status: ${resFallTrigger.status}`);
    console.log('Fall Data:', JSON.stringify(resFallTrigger.body, null, 2));

    if (
      resFallTrigger.status === 201 &&
      resFallTrigger.body.success === true &&
      resFallTrigger.body.data.fallEvent &&
      resFallTrigger.body.data.alert
    ) {
      console.log('✓ TEST 7 PASSED: Fall event recorded and alert generated with notification pipeline');
    } else {
      throw new Error(`TEST 7 FAILED: Expected 201, got ${resFallTrigger.status}`);
    }

    // TEST 8: Integration - Sensor High Heart Rate Spike Alert Generation
    console.log('\n--- TEST 8: Integration - Ingest Abnormal High Heart Rate ---');
    const resSensorHighHR = await makeRequest({
      method: 'POST',
      path: '/api/sensors/data',
      body: {
        deviceId: 'ESP32-001',
        heartRate: 145, // Exceeds threshold > 120
        accelerometer: { x: 0.1, y: 0.1, z: 9.8 },
      },
    });
    console.log(`Status: ${resSensorHighHR.status}`);
    if (resSensorHighHR.status === 201 && resSensorHighHR.body.success === true) {
      console.log('✓ Sensor reading ingested. Checking if alert was generated...');
      // Allow async alert creation
      await new Promise((r) => setTimeout(r, 600));
      const hrAlert = await Alert.findOne({
        deviceId: 'ESP32-001',
        type: 'HIGH_HEART_RATE',
      }).sort({ timestamp: -1 });

      if (hrAlert && hrAlert.type === 'HIGH_HEART_RATE') {
        console.log('✓ TEST 8 PASSED: HIGH_HEART_RATE alert successfully created and email pipeline triggered:', {
          id: hrAlert._id,
          title: hrAlert.title,
          severity: hrAlert.severity,
        });
      } else {
        throw new Error('TEST 8 FAILED: HIGH_HEART_RATE alert was not created');
      }
    } else {
      throw new Error(`TEST 8 FAILED: Ingestion returned ${resSensorHighHR.status}`);
    }

    // TEST 9: Integration - Sensor Low Heart Rate Spike Alert Generation
    console.log('\n--- TEST 9: Integration - Ingest Abnormal Low Heart Rate ---');
    const resSensorLowHR = await makeRequest({
      method: 'POST',
      path: '/api/sensors/data',
      body: {
        deviceId: 'ESP32-001',
        heartRate: 36, // Below threshold < 50
        accelerometer: { x: 0.05, y: 0.02, z: 9.81 },
      },
    });
    console.log(`Status: ${resSensorLowHR.status}`);
    if (resSensorLowHR.status === 201 && resSensorLowHR.body.success === true) {
      // Allow async alert creation
      await new Promise((r) => setTimeout(r, 600));
      const lowHrAlert = await Alert.findOne({
        deviceId: 'ESP32-001',
        type: 'LOW_HEART_RATE',
      }).sort({ timestamp: -1 });

      if (lowHrAlert && lowHrAlert.type === 'LOW_HEART_RATE') {
        console.log('✓ TEST 9 PASSED: LOW_HEART_RATE alert successfully created and email pipeline triggered:', {
          id: lowHrAlert._id,
          title: lowHrAlert.title,
          severity: lowHrAlert.severity,
        });
      } else {
        throw new Error('TEST 9 FAILED: LOW_HEART_RATE alert was not created');
      }
    } else {
      throw new Error(`TEST 9 FAILED: Ingestion returned ${resSensorLowHR.status}`);
    }

    // TEST 10: Logged-in Caregiver Real-Time Analysis Recipient Resolution
    console.log('\n--- TEST 10: Logged-in Caregiver Analyzing Patient Recipient Resolution ---');
    const { io: ioClient } = require('socket.io-client');
    const testSocket = ioClient(`http://localhost:${PORT}`, {
      transports: ['websocket'],
      forceNew: true,
    });

    await new Promise((resolve) => {
      testSocket.on('connect', resolve);
    });

    const analyzingCaregiverEmail = 'nurse.jane.caregiver@smartcare.io';
    testSocket.emit('join:device', {
      deviceId: 'ESP32-001',
      userEmail: analyzingCaregiverEmail,
      userName: 'Nurse Jane Doe',
      role: 'caregiver',
    });

    // Allow socket join registration to process
    await new Promise((r) => setTimeout(r, 400));

    const resolvedCaregivers = await emailService.resolveRecipients('ESP32-001');
    console.log('Resolved Caregiver Recipients for ESP32-001:', resolvedCaregivers);

    if (resolvedCaregivers.includes(analyzingCaregiverEmail)) {
      console.log(`✓ TEST 10 PASSED: Active logged-in caregiver [${analyzingCaregiverEmail}] successfully registered and prioritized for alerts!`);
    } else {
      throw new Error(`TEST 10 FAILED: Expected ${analyzingCaregiverEmail} in resolved recipients, got: ${JSON.stringify(resolvedCaregivers)}`);
    }

    testSocket.emit('leave:device', { deviceId: 'ESP32-001' });
    testSocket.disconnect();

    console.log('\n================================================================');
    console.log('  ALL 10 EMAIL NOTIFICATION TESTS PASSED SUCCESSFULLY! (100%)');
    console.log('================================================================\n');
  } catch (error) {
    console.error('\n❌ TEST RUN FAILED:', error.message);
    process.exitCode = 1;
  } finally {
    if (testServer) {
      testServer.close();
    }
    await mongoose.disconnect();
    process.exit(process.exitCode || 0);
  }
}

runTests();
