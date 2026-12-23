const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  week: { type: mongoose.Schema.Types.ObjectId, ref: 'AttendanceWeek', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  code: { type: String, required: true, unique: true, uppercase: true },
  status: { type: String, enum: ['active', 'closed'], default: 'active' },
  openedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  closedAt: { type: Date, default: null },
}, { timestamps: true });
+schema.index({ week: 1, status: 1 }, { unique: true, partialFilterExpression: { status: 'active' } });
module.exports = mongoose.model('AttendanceSession', schema);
