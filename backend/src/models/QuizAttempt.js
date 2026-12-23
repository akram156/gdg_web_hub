const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
  selectedIndex: { type: Number, required: true, min: -1, max: 3 },
  isCorrect: { type: Boolean, required: true },
  responseMs: { type: Number, default: null, min: 0 },
}, { _id: false });

const schema = new mongoose.Schema({
  session: { type: mongoose.Schema.Types.ObjectId, ref: 'QuizSession', required: true },
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  startedAt: { type: Date, default: Date.now },
  submittedAt: { type: Date, default: null },
  score: { type: Number, default: null, min: 0, max: 100 },
  correctCount: { type: Number, default: null, min: 0 },
  totalQuestions: { type: Number, required: true, min: 1 },
  durationMs: { type: Number, default: null, min: 0 },
  answers: { type: [answerSchema], default: [] },
}, { timestamps: true, toJSON: { transform(_doc, ret) { ret.id = String(ret._id); delete ret._id; delete ret.__v; return ret; } } });
schema.index({ session: 1, member: 1 }, { unique: true });
schema.index({ session: 1, score: -1, durationMs: 1 });
schema.index({ member: 1, submittedAt: -1 });
module.exports = mongoose.model('QuizAttempt', schema);
