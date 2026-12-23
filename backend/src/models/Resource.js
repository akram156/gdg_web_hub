const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', default: null },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  url: { type: String, required: true, maxlength: 1000 },
  format: { type: String, enum: ['pdf', 'link'], default: 'pdf' },
}, { timestamps: true, toJSON: { transform(_doc, ret) { ret.id = String(ret._id); delete ret._id; delete ret.__v; return ret; } } });
module.exports = mongoose.model('Resource', resourceSchema);
