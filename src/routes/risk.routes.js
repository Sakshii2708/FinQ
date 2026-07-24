const express = require('express');
const router = express.Router();
const { getRiskScore, getFlaggedAnomalies } = require('../controllers/risk.controller');
const { authenticateJWT } = require('../middleware/auth.middleware');

router.use(authenticateJWT);

router.get('/score', getRiskScore);
router.get('/flagged-transactions', getFlaggedAnomalies);

module.exports = router;
