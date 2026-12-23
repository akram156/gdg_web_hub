const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, required: true, trim: true, maxlength: 3000 },
  thumbnail: { type: String, default: null, maxlength: 1000 },
  level: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
  status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, toJSON: { virtuals: true, transform(_doc, ret) { ret.id = String(ret._id); delete ret._id; delete ret.__v; return ret; } } });
courseSchema.index({ status: 1, createdAt: -1 });
module.exports = mongoose.model('Course', courseSchema);
