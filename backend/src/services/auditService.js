const AuditLog = require('../models/AuditLog');
const logger = require('../utils/logger');

// Auditing must never break the request that triggered it.
async function record({ actor = null, action, entityType, entityId = null, metadata = {}, ip = null }) {
  try {
    await AuditLog.create({ actor, action, entityType, entityId, metadata, ip });
  } catch (err) {
    logger.error('Failed to write audit log', action, err.message);
  }
}

module.exports = { record };
