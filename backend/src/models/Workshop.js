const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, unique: true },
  scheduledAt: { type: Date, required: true },
  mentor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  labNumber: { type: String, required: true, trim: true, maxlength: 30 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, toJSON: { transform(_doc, ret) { ret.id = String(ret._id); delete ret._id; delete ret.__v; return ret; } } });
schema.index({ scheduledAt: 1 });
module.exports = mongoose.model('Workshop', schema);
