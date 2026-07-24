const express = require('express');
const router = express.Router();
const { askChatAssistant } = require('../controllers/chat.controller');
const { authenticateJWT } = require('../middleware/auth.middleware');
const { chatRateLimiter } = require('../middleware/rateLimit.middleware');

router.use(authenticateJWT);

router.post('/ask', chatRateLimiter, askChatAssistant);

module.exports = router;
