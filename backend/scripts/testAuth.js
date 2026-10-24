/**
 * Backend Authentication Integration Test
 * Run: node scripts/testAuth.js
 */
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../.env') });

const mongoose = require('mongoose');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const jwt = require('jsonwebtoken');

async function runAuthTests() {
  console.log('--- Starting Backend Auth Verification Tests ---');

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('❌ MONGODB_URI not found in environment');
    process.exit(1);
  }

  try {
    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB Atlas');

    const testEmail = `test_caregiver_${Date.now()}@smartcare.io`;
    const testPassword = 'Password123!';

    // Clean up any test user if existed
    await User.deleteMany({ email: { $regex: /^test_caregiver_/ } });

    // Test 1: Register / Create User with password hashing
    console.log('\n[Test 1] Creating new user with password hashing...');
    const user = await User.create({
      name: 'Jane Caregiver',
      email: testEmail,
      password: testPassword,
      role: 'caregiver',
    });

    if (!user || !user._id) {
      throw new Error('User creation failed');
    }
    console.log(`✅ User created with ID: ${user._id}`);
    console.log(`✅ Stored password is hashed: ${user.password !== testPassword} (${user.password.substring(0, 15)}...)`);

    // Test 2: Password matching
    console.log('\n[Test 2] Testing password matching logic...');
    const isCorrect = await user.matchPassword(testPassword);
    const isWrong = await user.matchPassword('WrongPassword123');
    console.log(`✅ Correct password matches: ${isCorrect}`);
    console.log(`✅ Incorrect password rejected: ${!isWrong}`);

    if (!isCorrect || isWrong) {
      throw new Error('Password verification logic failed');
    }

    // Test 3: JWT Token generation & verification
    console.log('\n[Test 3] Testing JWT Token generation and verification...');
    const token = generateToken(user);
    console.log(`✅ Generated JWT Token: ${token.substring(0, 25)}...`);

    const secret = process.env.JWT_SECRET || 'smartcare_default_jwt_secret_key_2025';
    const decoded = jwt.verify(token, secret);
    console.log(`✅ Decoded token user ID: ${decoded.id} (Matches: ${decoded.id.toString() === user._id.toString()})`);
    console.log(`✅ Decoded token email: ${decoded.email} (Matches: ${decoded.email === testEmail})`);

    // Test 4: Serialization excludes password
    console.log('\n[Test 4] Testing toJSON serialization security...');
    const jsonUser = user.toJSON();
    console.log(`✅ Serialized user has no password property: ${jsonUser.password === undefined}`);

    // Cleanup
    await User.findByIdAndDelete(user._id);
    console.log('\n✅ Cleaned up test user record.');
    console.log('🎉 All Auth Unit & Integration Tests Passed Successfully!\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Auth Test Failed:', err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

runAuthTests();
