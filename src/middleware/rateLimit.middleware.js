const rateLimit = require('express-rate-limit');

/**
 * Rate Limiter for AI Insights Generation
 * Max 20 requests per 15 minutes window per IP
 */
const insightsRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'Too many insight generation requests. Please try again after 15 minutes.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * Rate Limiter for Financial Chat Assistant
 * Max 30 requests per 15 minutes window per IP
 */
const chatRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: {
    success: false,
    message: 'Too many chat requests. Please slow down and try again shortly.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

module.exports = {
  insightsRateLimiter,
  chatRateLimiter
};
