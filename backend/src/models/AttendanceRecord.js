const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  week: { type: mongoose.Schema.Types.ObjectId, ref: 'AttendanceWeek', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['present', 'absent', 'pending'], required: true },
  scannedAt: { type: Date, default: null },
  editedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });
schema.index({ week: 1, member: 1 }, { unique: true });
schema.index({ member: 1, status: 1 });
module.exports = mongoose.model('AttendanceRecord', schema);
