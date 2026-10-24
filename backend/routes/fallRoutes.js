const express = require('express');
const router = express.Router();
const {
  triggerFallEvent,
  getFallsOrSingleFall,
  getFallsByDevice,
  getFallById,
  updateFallStatus,
} = require('../controllers/fallController');

// Trigger or simulate real-time fall event
router.post('/trigger', triggerFallEvent);
router.post('/simulate', triggerFallEvent);
router.post('/', triggerFallEvent);

// Update status
router.patch('/:fallId/status', updateFallStatus);

// Explicit query routes
router.get('/device/:deviceId', getFallsByDevice);
router.get('/event/:fallId', getFallById);

// Dynamic route handling both /api/falls/:deviceId and /api/falls/:fallId
router.get('/:identifier', getFallsOrSingleFall);

module.exports = router;

