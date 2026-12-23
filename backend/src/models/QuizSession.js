const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
  code: { type: String, required: true, unique: true, uppercase: true, index: true },
  host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['waiting', 'active', 'closed'], default: 'waiting' },
  startedAt: { type: Date, default: Date.now },
  currentQuestionIndex: { type: Number, default: 0, min: 0 },
  questionStartedAt: { type: Date, default: null },
  closedAt: { type: Date, default: null },
}, { timestamps: true, toJSON: { transform(_doc, ret) { ret.id = String(ret._id); delete ret._id; delete ret.__v; return ret; } } });
schema.index({ status: 1, startedAt: -1 });
schema.index({ quiz: 1 }, { unique: true, partialFilterExpression: { status: 'active' } });
schema.index({ quiz: 1 }, { unique: true, partialFilterExpression: { status: 'waiting' } });
module.exports = mongoose.model('QuizSession', schema);
