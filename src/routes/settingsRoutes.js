const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');

router.get('/settings', settingsController.getAllSettings);
router.put('/settings', settingsController.updateSettings);
router.post('/settings/reset', settingsController.resetSettings);

module.exports = router;
