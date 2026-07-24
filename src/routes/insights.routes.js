const express = require('express');
const router = express.Router();
const { getGeneratedInsights } = require('../controllers/insights.controller');
const { authenticateJWT } = require('../middleware/auth.middleware');
const { insightsRateLimiter } = require('../middleware/rateLimit.middleware');

router.use(authenticateJWT);

router.get('/generate', insightsRateLimiter, getGeneratedInsights);

module.exports = router;
