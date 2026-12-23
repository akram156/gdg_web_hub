const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  enrolledAt: { type: Date, default: Date.now },
}, { timestamps: true });
schema.index({ course: 1, member: 1 }, { unique: true });
module.exports = mongoose.model('CourseEnrollment', schema);
