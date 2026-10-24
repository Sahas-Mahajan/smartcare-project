const express = require('express');
const router = express.Router();
const {
  getNotificationStatus,
  verifySmtp,
  testEmailNotification,
} = require('../controllers/notificationController');

// Status and diagnostic routes
router.get('/status', getNotificationStatus);
router.post('/verify-smtp', verifySmtp);

// Testing email notification dispatch
router.post('/test-email', testEmailNotification);

module.exports = router;
