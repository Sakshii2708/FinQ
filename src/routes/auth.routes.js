const express = require('express');
const router = express.Router();
const { register, login, getMe } = require('../controllers/auth.controller');
const { authenticateJWT } = require('../middleware/auth.middleware');

// Public auth routes
router.post('/register', register);
router.post('/login', login);

// Protected profile route
router.get('/me', authenticateJWT, getMe);

module.exports = router;
