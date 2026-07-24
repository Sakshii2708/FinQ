const express = require('express');
const router = express.Router();
const { updateSettings, resetUserData } = require('../controllers/settings.controller');
const { authenticateJWT } = require('../middleware/auth.middleware');

router.use(authenticateJWT);

router.patch('/', updateSettings);
router.post('/reset-data', resetUserData);

module.exports = router;
