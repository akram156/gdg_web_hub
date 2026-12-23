const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, default: '', trim: true, maxlength: 2000 },
  position: { type: Number, required: true, min: 0 },
  videoUrl: { type: String, default: null, maxlength: 1000 },
  content: { type: String, default: '', maxlength: 30000 },
}, { timestamps: true, toJSON: { transform(_doc, ret) { ret.id = String(ret._id); delete ret._id; delete ret.__v; return ret; } } });
lessonSchema.index({ course: 1, position: 1 }, { unique: true });
module.exports = mongoose.model('Lesson', lessonSchema);
