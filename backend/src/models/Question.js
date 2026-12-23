const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
  prompt: { type: String, required: true, trim: true, maxlength: 1000 },
  options: { type: [{ type: String, trim: true, maxlength: 300 }], validate: { validator: (value) => value.length === 4, message: 'A question must have exactly four options.' } },
  correctIndex: { type: Number, required: true, min: 0, max: 3, select: false },
  explanation: { type: String, default: '', trim: true, maxlength: 1000 },
  position: { type: Number, required: true, min: 0 },
}, { timestamps: true, toJSON: { transform(_doc, ret) { ret.id = String(ret._id); delete ret._id; delete ret.__v; delete ret.correctIndex; return ret; } } });
schema.index({ quiz: 1, position: 1 }, { unique: true });
module.exports = mongoose.model('Question', schema);
