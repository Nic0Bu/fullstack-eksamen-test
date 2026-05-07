const mongoose = require('mongoose');

const securityIncidentSchema = new mongoose.Schema(
  {
    // 'rate-limit': user hit the rate limit
    // 'ip-mismatch': IP in JWT does not match incoming request IP
    type: { type: String, enum: ['rate-limit', 'ip-mismatch'], required: true },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    details: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SecurityIncident', securityIncidentSchema);
