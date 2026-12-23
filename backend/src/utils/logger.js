const env = require('../config/env');
const noop = () => {};
module.exports = {
  info: env.isTest ? noop : (...a) => console.log('[info]', ...a),
  warn: env.isTest ? noop : (...a) => console.warn('[warn]', ...a),
  error: env.isTest ? noop : (...a) => console.error('[error]', ...a),
};
