const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  completedAt: { type: Date, default: null },
  bookmarkedAt: { type: Date, default: null },
}, { timestamps: true });
schema.index({ lesson: 1, member: 1 }, { unique: true });
schema.index({ course: 1, member: 1 });
module.exports = mongoose.model('LessonProgress', schema);
