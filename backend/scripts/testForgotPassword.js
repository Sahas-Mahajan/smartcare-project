const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../.env') });

const mongoose = require('mongoose');
const { app } = require('../server');
const User = require('../models/User');
const PasswordReset = require('../models/PasswordReset');

async function testForgotPasswordFlow() {
  console.log('--- Starting Forgot Password Route Test ---');

  const testPort = 5098;
  const server = app.listen(testPort, async () => {
    try {
      const baseUrl = `http://localhost:${testPort}/api/auth`;
      const testEmail = `forgot_test_${Date.now()}@smartcare.io`;
      const originalPassword = 'OriginalPass123!';
      const newPassword = 'NewSecretPassword456!';

      // 1. Create a dummy user directly in DB
      await User.deleteMany({ email: testEmail });
      const user = await User.create({
        name: 'Forgot Test User',
        email: testEmail,
        password: originalPassword,
        role: 'caregiver',
      });
      console.log(`✅ Created test user: ${testEmail}`);

      // 2. Test forgot-password with non-existent email -> 404
      console.log('\n[Test 1] Testing forgot-password with unknown email (expect 404)...');
      const unknownRes = await fetch(`${baseUrl}/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'nonexistent_user_xyz@smartcare.io' }),
      });
      const unknownData = await unknownRes.json();
      console.log(`Status: ${unknownRes.status} (Expected 404), Message: ${unknownData.message}`);
      if (unknownRes.status !== 404) throw new Error('Expected 404 for unknown email');

      // 3. Test forgot-password with registered email -> sends OTP & saves in DB
      console.log('\n[Test 2] Testing forgot-password with registered email (expect 200)...');
      const forgotRes = await fetch(`${baseUrl}/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail }),
      });
      const forgotData = await forgotRes.json();
      console.log(`Status: ${forgotRes.status} (Expected 200), Success: ${forgotData.success}`);
      console.log(`Message: ${forgotData.message}`);
      if (forgotRes.status !== 200 || !forgotData.success) throw new Error('Forgot password request failed');

      // 4. Verify OTP document in MongoDB
      const resetRecord = await PasswordReset.findOne({ email: testEmail });
      if (!resetRecord) throw new Error('PasswordReset OTP record not found in MongoDB');
      console.log(`✅ PasswordReset OTP created in DB: ${resetRecord.otp}`);

      // 5. Test reset-password with wrong OTP -> 400
      console.log('\n[Test 3] Testing reset-password with invalid OTP (expect 400)...');
      const wrongOtpRes = await fetch(`${baseUrl}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmail,
          otp: '000000',
          newPassword: newPassword,
        }),
      });
      const wrongOtpData = await wrongOtpRes.json();
      console.log(`Status: ${wrongOtpRes.status} (Expected 400), Message: ${wrongOtpData.message}`);
      if (wrongOtpRes.status !== 400) throw new Error('Expected 400 for wrong OTP');

      // 6. Test reset-password with correct OTP -> 200
      console.log('\n[Test 4] Testing reset-password with correct OTP (expect 200)...');
      const correctResetRes = await fetch(`${baseUrl}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmail,
          otp: resetRecord.otp,
          newPassword: newPassword,
        }),
      });
      const correctResetData = await correctResetRes.json();
      console.log(`Status: ${correctResetRes.status} (Expected 200), Success: ${correctResetData.success}`);
      console.log(`Message: ${correctResetData.message}`);
      if (correctResetRes.status !== 200 || !correctResetData.success) throw new Error('Password reset failed');

      // 7. Verify login with old password fails (401)
      console.log('\n[Test 5] Testing login with old password (expect 401)...');
      const oldLoginRes = await fetch(`${baseUrl}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, password: originalPassword }),
      });
      console.log(`Status: ${oldLoginRes.status} (Expected 401)`);
      if (oldLoginRes.status !== 401) throw new Error('Old password was still accepted');

      // 8. Verify login with new password succeeds (200)
      console.log('\n[Test 6] Testing login with new password (expect 200)...');
      const newLoginRes = await fetch(`${baseUrl}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, password: newPassword }),
      });
      const newLoginData = await newLoginRes.json();
      console.log(`Status: ${newLoginRes.status} (Expected 200), Success: ${newLoginData.success}`);
      if (newLoginRes.status !== 200 || !newLoginData.data?.token) throw new Error('New password login failed');
      console.log(`✅ Login with new password succeeded! Token: ${newLoginData.data.token.substring(0, 15)}...`);

      // Cleanup
      await User.deleteMany({ email: testEmail });
      await PasswordReset.deleteMany({ email: testEmail });
      console.log('\n🎉 ALL FORGOT PASSWORD TESTS PASSED PERFECTLY!');
    } catch (err) {
      console.error('\n❌ Test Error:', err);
    } finally {
      server.close();
      await mongoose.connection.close();
      process.exit(0);
    }
  });
}

testForgotPasswordFlow();
