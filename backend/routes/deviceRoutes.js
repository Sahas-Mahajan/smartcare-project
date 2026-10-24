const express = require('express');
const router = express.Router();
const { getDevices, getDevice } = require('../controllers/deviceController');
const { postSensorData } = require('../controllers/sensorController');

// Registered devices list & hardware ingestion fallback
router.get('/', getDevices);
router.post('/', postSensorData);

// Direct hardware telemetry / heartbeat aliases on device endpoints
router.post('/telemetry', postSensorData);
router.post('/heartbeat', postSensorData);
router.post('/ping', postSensorData);

// Single device details and ingestion by deviceId
router.get('/:deviceId', getDevice);
router.post('/:deviceId', postSensorData);
router.put('/:deviceId', postSensorData);

module.exports = router;

