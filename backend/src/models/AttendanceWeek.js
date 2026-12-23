const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  label: { type: String, required: true, trim: true, maxlength: 80 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
schema.index({ course: 1, label: 1 }, { unique: true });
module.exports = mongoose.model('AttendanceWeek', schema);
