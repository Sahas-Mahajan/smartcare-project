const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../.env') });

const mongoose = require('mongoose');
const express = require('express');
const http = require('http');
const connectDB = require('../config/db');
const authRoutes = require('../routes/authRoutes');
const User = require('../models/User');
const EmailVerification = require('../models/EmailVerification');

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);

const PORT = 5088;

function makeRequest({ method = 'GET', path = '/', body = null }) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const options = {
      hostname: '127.0.0.1',
      port: PORT,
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
        } catch {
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

async function testOtpFlow() {
  console.log('====================================================');
  console.log('  Testing SmartCare 6-Digit Email OTP Verification  ');
  console.log('====================================================\n');

  let server;
  try {
    await connectDB();
    server = app.listen(PORT);
    console.log(`[Test Server] Listening on port ${PORT}`);

    const testEmail = `test_caregiver_${Date.now()}@gmail.com`;
    const testName = 'Sarah Caregiver';
    const testPass = 'SecureCaregiver123!';
    const testRole = 'Caregiver';

    // Step 1: Request 6-digit OTP
    console.log(`\n[Step 1] Requesting 6-Digit OTP for: ${testEmail}...`);
    const sendRes = await makeRequest({
      method: 'POST',
      path: '/api/auth/send-otp',
      body: {
        name: testName,
        email: testEmail,
        password: testPass,
        role: testRole,
      },
    });

    console.log(`Send Status: ${sendRes.status}`);
    console.log(`Send Response:`, JSON.stringify(sendRes.body, null, 2));

    if (sendRes.status !== 200 || !sendRes.body.success) {
      throw new Error(`Failed to send OTP: ${sendRes.body.message}`);
    }

    // Step 2: Check database for stored 6-digit OTP
    const storedRecord = await EmailVerification.findOne({ email: testEmail });
    if (!storedRecord || !storedRecord.otp || storedRecord.otp.length !== 6) {
      throw new Error('EmailVerification record was not created or OTP is not 6 digits');
    }
    console.log(`✅ [Step 2] Found 6-digit OTP in database: ${storedRecord.otp}`);

    // Step 3: Test invalid OTP
    console.log('\n[Step 3] Testing rejection of invalid OTP...');
    const badRes = await makeRequest({
      method: 'POST',
      path: '/api/auth/verify-register',
      body: {
        name: testName,
        email: testEmail,
        password: testPass,
        role: testRole,
        otp: '000000',
      },
    });

    console.log(`Bad OTP Status: ${badRes.status}`);
    console.log(`Bad OTP Message: ${badRes.body.message}`);

    if (badRes.status === 400 && !badRes.body.success) {
      console.log('✅ Invalid OTP properly rejected with 400 Bad Request!');
    } else {
      throw new Error('Invalid OTP was unexpectedly accepted');
    }

    // Step 4: Test correct OTP verification
    console.log(`\n[Step 4] Verifying with correct OTP: ${storedRecord.otp}...`);
    const verifyRes = await makeRequest({
      method: 'POST',
      path: '/api/auth/verify-register',
      body: {
        name: testName,
        email: testEmail,
        password: testPass,
        role: testRole,
        otp: storedRecord.otp,
      },
    });

    console.log(`Verify Status: ${verifyRes.status}`);
    console.log(`Verify Response:`, JSON.stringify(verifyRes.body, null, 2));

    if (verifyRes.status !== 201 || !verifyRes.body.success || !verifyRes.body.data.token) {
      throw new Error(`OTP Verification failed: ${verifyRes.body.message}`);
    }

    // Step 5: Check that user exists in database and OTP record was deleted
    const createdUser = await User.findOne({ email: testEmail });
    if (!createdUser) {
      throw new Error('User was not created in database after OTP verification');
    }
    console.log(`✅ [Step 5] User verified and stored in MongoDB with ID: ${createdUser._id}, Role: ${createdUser.role}`);

    const remainingOtps = await EmailVerification.find({ email: testEmail });
    if (remainingOtps.length !== 0) {
      throw new Error('Used OTP was not cleaned up');
    }
    console.log('✅ Used OTP cleaned up from email_verifications collection');

    // Clean up test user
    await User.deleteMany({ email: testEmail });

    console.log('\n====================================================');
    console.log('  ALL EMAIL OTP VALIDATION TESTS PASSED (100%)');
    console.log('====================================================\n');
  } catch (err) {
    console.error('❌ Test failed:', err.message);
  } finally {
    if (server) {
      server.close();
    }
    await mongoose.disconnect();
    process.exit(0);
  }
}

testOtpFlow();
