const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const base = {
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.isTest,
  handler: (_req, res) =>
    res.status(429).json({
      success: false,
      error: { code: 'RATE_LIMITED', message: 'Too many requests. Please wait a moment and try again.' },
    }),
};

const globalLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 600 });
// Brute-force protection for credential endpoints.
const authLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 20 });

module.exports = { globalLimiter, authLimiter };
