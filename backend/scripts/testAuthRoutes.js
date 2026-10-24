/**
 * Backend Auth HTTP Routes Verification Test
 * Run: node scripts/testAuthRoutes.js
 */
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../.env') });

const { app } = require('../server');
const mongoose = require('mongoose');
const User = require('../models/User');

async function testHttpAuthRoutes() {
  console.log('--- Starting Backend Auth HTTP Route Tests ---');

  const server = app.listen(5099, async () => {
    try {
      const baseUrl = 'http://localhost:5099/api/auth';
      const testEmail = `route_test_${Date.now()}@smartcare.io`;
      const testPassword = 'SecurePassword123!';

      // 1. Test Registration
      console.log('\n[Route Test 1] Testing POST /api/auth/register...');
      const registerRes = await fetch(`${baseUrl}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Jane Caregiver',
          email: testEmail,
          password: testPassword,
          role: 'Caregiver',
        }),
      });

      const registerData = await registerRes.json();
      console.log(`Status: ${registerRes.status}`);
      console.log(`Success: ${registerData.success}, Message: ${registerData.message}`);
      if (!registerData.success || !registerData.data.token) {
        throw new Error('Registration endpoint failed');
      }
      const token = registerData.data.token;
      console.log(`✅ Token received: ${token.substring(0, 20)}...`);
      console.log(`✅ User role normalized: ${registerData.data.user.role}`);

      // 2. Test Duplicate Registration (should fail 400)
      console.log('\n[Route Test 2] Testing duplicate registration (should return 400)...');
      const dupRes = await fetch(`${baseUrl}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Jane Caregiver',
          email: testEmail,
          password: testPassword,
        }),
      });
      const dupData = await dupRes.json();
      console.log(`Status: ${dupRes.status} (Expected 400), Success: ${dupData.success}`);
      if (dupRes.status !== 400) {
        throw new Error('Duplicate registration did not return 400');
      }
      console.log(`✅ Duplicate registration blocked correctly: "${dupData.message}"`);

      // 3. Test Login with wrong password (should fail 401)
      console.log('\n[Route Test 3] Testing POST /api/auth/login with wrong password...');
      const wrongLoginRes = await fetch(`${baseUrl}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmail,
          password: 'IncorrectPassword',
        }),
      });
      const wrongLoginData = await wrongLoginRes.json();
      console.log(`Status: ${wrongLoginRes.status} (Expected 401), Success: ${wrongLoginData.success}`);
      if (wrongLoginRes.status !== 401) {
        throw new Error('Wrong password login did not return 401');
      }
      console.log(`✅ Wrong password rejected correctly: "${wrongLoginData.message}"`);

      // 4. Test Login with correct credentials
      console.log('\n[Route Test 4] Testing POST /api/auth/login with correct credentials...');
      const loginRes = await fetch(`${baseUrl}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmail,
          password: testPassword,
        }),
      });
      const loginData = await loginRes.json();
      console.log(`Status: ${loginRes.status}, Success: ${loginData.success}`);
      if (!loginData.success || !loginData.data.token) {
        throw new Error('Login with correct password failed');
      }
      console.log(`✅ Login successful, Token: ${loginData.data.token.substring(0, 20)}...`);

      // 5. Test Protected GET /api/auth/me with JWT Token
      console.log('\n[Route Test 5] Testing GET /api/auth/me with Bearer token...');
      const meRes = await fetch(`${baseUrl}/me`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const meData = await meRes.json();
      console.log(`Status: ${meRes.status}, User Name: ${meData.data?.user?.name}, Email: ${meData.data?.user?.email}`);
      if (!meData.success || meData.data.user.email !== testEmail.toLowerCase()) {
        throw new Error('Protected /me route failed');
      }
      console.log('✅ Protected /me endpoint authenticated and returned user payload successfully');

      // 6. Test Protected GET /api/auth/me WITHOUT Token (should fail 401)
      console.log('\n[Route Test 6] Testing GET /api/auth/me without token (should fail 401)...');
      const unauthRes = await fetch(`${baseUrl}/me`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      const unauthData = await unauthRes.json();
      console.log(`Status: ${unauthRes.status} (Expected 401), Success: ${unauthData.success}`);
      if (unauthRes.status !== 401) {
        throw new Error('Unauthenticated request was not blocked');
      }
      console.log(`✅ Unauthorized request blocked correctly: "${unauthData.message}"`);

      // Clean up test user
      await User.deleteOne({ email: testEmail });
      console.log('\n✅ Cleaned up test user record.');
      console.log('🎉 All Auth Route End-to-End Tests Passed!\n');

      server.close();
      await mongoose.disconnect();
      process.exit(0);
    } catch (err) {
      console.error('❌ Auth Route Test Failed:', err);
      server.close();
      await mongoose.disconnect();
      process.exit(1);
    }
  });
}

testHttpAuthRoutes();
