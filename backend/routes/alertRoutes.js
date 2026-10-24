const express = require('express');
const router = express.Router();
const {
  createAlert,
  getAlertsByDevice,
  markAlertRead,
} = require('../controllers/alertController');

// Create alert
router.post('/', createAlert);

// Mark a specific alert as read
router.put('/:alertId/read', markAlertRead);

// Get alerts for a device
router.get('/:deviceId', getAlertsByDevice);

module.exports = router;

