const express = require('express');
const router = express.Router();
const {
  postSensorData,
  getLatestSensorData,
  getSensorHistory,
} = require('../controllers/sensorController');
const { validateSensorData } = require('../middleware/validateSensorData');

// Hardware ESP32 Endpoints (Matches C++ payload & URL formats)
router.post('/telemetry', postSensorData);
router.post('/', postSensorData);

// Standard API Endpoint
router.post('/data', postSensorData);

// Fetch latest sensor reading for a specific device
router.get('/latest/:deviceId', getLatestSensorData);
router.get('/latest', getLatestSensorData);

// Fetch historical sensor readings with pagination
router.get('/history/:deviceId', getSensorHistory);
router.get('/history', getSensorHistory);

module.exports = router;