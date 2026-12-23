const crypto = require('crypto');
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const Lesson = require('../models/Lesson');
const QuizSession = require('../models/QuizSession');
const QuizAttempt = require('../models/QuizAttempt');
const ApiError = require('../utils/ApiError');
const audit = require('./auditService');
const { isAdmin, assertCourseAccess, assignedCourseIds } = require('../utils/courseAccess');

const isStaff = (user) => ['admin', 'mentor'].includes(user.role);
const log = (user, action, type, id, metadata = {}, ctx = {}) => audit.record({ actor: user._id, action, entityType: type, entityId: id, metadata, ip: ctx.ip });
const populatedQuiz = { path: 'lesson', populate: { path: 'course', select: 'title slug' } };

async function ensureNoLiveSession(quizId) {
  if (await QuizSession.exists({ quiz: quizId, status: { $in: ['waiting', 'active'] } })) {
    throw ApiError.conflict('Close the waiting or live session before editing this quiz.', 'QUIZ_SESSION_ACTIVE');
  }
}

async function assertQuizAccess(quizId, user) {
  if (isAdmin(user)) return;
  const quiz = await Quiz.findById(quizId).select('lesson');
  if (!quiz) throw ApiError.notFound('Quiz not found.');
  const lesson = await Lesson.findById(quiz.lesson).select('course');
  if (!lesson) throw ApiError.notFound('Lesson not found.');
  assertCourseAccess(user, lesson.course);
}

async function list(user) {
  if (isStaff(user)) {
    const lessons = isAdmin(user) ? null : await Lesson.find({ course: { $in: assignedCourseIds(user) } }).select('_id').lean();
    const quizFilter = lessons ? { lesson: { $in: lessons.map((lesson) => lesson._id) } } : {};
    const quizzes = await Quiz.find(quizFilter).populate(populatedQuiz).sort({ updatedAt: -1 });
    const questions = await Question.aggregate([{ $match: { quiz: { $in: quizzes.map((quiz) => quiz._id) } } }, { $group: { _id: '$quiz', count: { $sum: 1 } } }]);
    const counts = new Map(questions.map((item) => [String(item._id), item.count]));
    const sessions = await QuizSession.find({ status: { $in: ['waiting', 'active'] }, quiz: { $in: quizzes.map((quiz) => quiz._id) } }).select('quiz code startedAt status').lean();
    const liveByQuiz = new Map(sessions.map((session) => [String(session.quiz), session]));
    return { quizzes: quizzes.map((quiz) => ({ ...quiz.toJSON(), lesson: quiz.lesson, questionCount: counts.get(String(quiz._id)) || 0, liveSession: liveByQuiz.get(String(quiz._id)) || null })) };
  }

  const sessions = await QuizSession.find({ status: { $in: ['waiting', 'active'] } }).sort({ startedAt: -1 }).populate({ path: 'quiz', match: { status: 'published' }, populate: populatedQuiz });
  const visible = sessions.filter((session) => session.quiz);
  const attempts = await QuizAttempt.find({ member: user._id, session: { $in: visible.map((session) => session._id) } }).select('session submittedAt').lean();
  const bySession = new Map(attempts.map((attempt) => [String(attempt.session), attempt]));
  const results = await QuizAttempt.find({ member: user._id, submittedAt: { $ne: null } }).sort({ submittedAt: -1 }).limit(30).populate({ path: 'quiz', populate: populatedQuiz }).populate('session', 'code');
  return {
    activeSessions: visible.map((session) => ({ session: { id: String(session._id), code: session.code, startedAt: session.startedAt, status: session.status }, quiz: session.quiz, attempt: bySession.has(String(session._id)) ? { submittedAt: bySession.get(String(session._id)).submittedAt } : null })),
    results: results.map((attempt) => ({ score: attempt.score, correctCount: attempt.correctCount, totalQuestions: attempt.totalQuestions, submittedAt: attempt.submittedAt, quiz: attempt.quiz, sessionCode: attempt.session?.code })),
  };
}

async function getQuiz(id, user) {
  await assertQuizAccess(id, user);
  const quiz = await Quiz.findById(id).populate(populatedQuiz);
  if (!quiz) throw ApiError.notFound('Quiz not found.');
  const questions = await Question.find({ quiz: id }).select('+correctIndex').sort({ position: 1 });
  return { quiz, questions: questions.map((question) => ({ ...question.toJSON(), correctIndex: question.correctIndex })) };
}

async function createQuiz(data, user, ctx) {
  const lesson = await Lesson.findById(data.lesson).select('course');
  if (!lesson) throw ApiError.notFound('Lesson not found.');
  assertCourseAccess(user, lesson.course);
  try {
    const quiz = await Quiz.create({ ...data, createdBy: user._id, status: 'draft' });
    await log(user, 'quiz.create', 'Quiz', quiz._id, { lesson: quiz.lesson, title: quiz.title }, ctx);
    return quiz;
  } catch (error) {
    if (error.code === 11000) throw ApiError.conflict('This lesson already has a quiz.', 'LESSON_QUIZ_EXISTS');
    throw error;
  }
}

async function updateQuiz(id, patch, user, ctx) {
  await assertQuizAccess(id, user);
  const quiz = await Quiz.findById(id);
  if (!quiz) throw ApiError.notFound('Quiz not found.');
  await ensureNoLiveSession(quiz._id);
  if (patch.status === 'published' && await Question.countDocuments({ quiz: quiz._id }) === 0) {
    throw ApiError.badRequest('Add at least one question before publishing.', 'QUIZ_EMPTY');
  }
  const changes = {};
  for (const [key, value] of Object.entries(patch)) {
    if (quiz[key] !== value) { changes[key] = { from: quiz[key], to: value }; quiz[key] = value; }
  }
  if (Object.keys(changes).length) {
    await quiz.save();
    await log(user, 'quiz.update', 'Quiz', quiz._id, { changes }, ctx);
  }
  return quiz;
}

async function addQuestion(quizId, data, user, ctx) {
  await assertQuizAccess(quizId, user);
  const quiz = await Quiz.findById(quizId);
  if (!quiz) throw ApiError.notFound('Quiz not found.');
  await ensureNoLiveSession(quiz._id);
  const count = await Question.countDocuments({ quiz: quizId });
  if (count >= 50) throw ApiError.badRequest('A quiz can have up to 50 questions.', 'QUESTION_LIMIT');
  const question = await Question.create({ ...data, quiz: quizId, position: count });
  await log(user, 'quiz.question.create', 'Question', question._id, { quiz: quizId, position: question.position }, ctx);
  return question;
}

async function updateQuestion(quizId, questionId, data, user, ctx) {
  await assertQuizAccess(quizId, user);
  await ensureNoLiveSession(quizId);
  const question = await Question.findOneAndUpdate({ _id: questionId, quiz: quizId }, data, { new: true, runValidators: true }).select('+correctIndex');
  if (!question) throw ApiError.notFound('Question not found.');
  await log(user, 'quiz.question.update', 'Question', question._id, { quiz: quizId }, ctx);
  return { ...question.toJSON(), correctIndex: question.correctIndex };
}

async function deleteQuestion(quizId, questionId, user, ctx) {
  await assertQuizAccess(quizId, user);
  await ensureNoLiveSession(quizId);
  const question = await Question.findOneAndDelete({ _id: questionId, quiz: quizId });
  if (!question) throw ApiError.notFound('Question not found.');
  const remaining = await Question.find({ quiz: quizId }).sort({ position: 1 });
  for (const [position, item] of remaining.entries()) if (item.position !== position) await Question.updateOne({ _id: item._id }, { $set: { position } });
  await log(user, 'quiz.question.delete', 'Question', question._id, { quiz: quizId }, ctx);
}

async function startSession(quizId, user, ctx) {
  await assertQuizAccess(quizId, user);
  const quiz = await Quiz.findById(quizId);
  if (!quiz) throw ApiError.notFound('Quiz not found.');
  if (quiz.status !== 'published') throw ApiError.conflict('Publish this quiz before starting a session.', 'QUIZ_NOT_PUBLISHED');
  if (!await Question.exists({ quiz: quizId })) throw ApiError.badRequest('Add at least one question first.', 'QUIZ_EMPTY');
  if (await QuizSession.exists({ quiz: quizId, status: { $in: ['waiting', 'active'] } })) throw ApiError.conflict('This quiz already has a waiting or live session.', 'QUIZ_SESSION_ACTIVE');
  let session;
  for (let tries = 0; tries < 3; tries += 1) {
    try {
      session = await QuizSession.create({ quiz: quizId, host: user._id, code: crypto.randomBytes(5).toString('hex').toUpperCase(), status: 'waiting', currentQuestionIndex: 0, questionStartedAt: null });
      break;
    } catch (error) {
      if (error.code !== 11000 || tries === 2) throw error;
    }
  }
  await log(user, 'quiz.session.start', 'QuizSession', session._id, { quiz: quizId, code: session.code }, ctx);
  return session;
}

async function findSession(code) {
  const session = await QuizSession.findOne({ code: code.toUpperCase() }).populate({ path: 'quiz', populate: populatedQuiz });
  if (!session?.quiz) throw ApiError.notFound('Quiz session not found.');
  return session;
}

async function sessionInfo(code, user) {
  const session = await findSession(code);
  const attempt = await QuizAttempt.findOne({ session: session._id, member: user._id }).select('startedAt submittedAt score correctCount totalQuestions durationMs');
  if (session.status === 'closed' && !attempt) throw ApiError.notFound('Quiz session is closed.');
  if (session.quiz.status !== 'published') throw ApiError.notFound('Quiz session is unavailable.');
  const questions = await Question.find({ quiz: session.quiz._id }).sort({ position: 1 }).select('prompt options position');
  const questionCount = questions.length;
  const currentQuestion = session.status === 'active' ? questions[session.currentQuestionIndex] : null;
  return {
    session: { code: session.code, status: session.status, startedAt: session.startedAt, currentQuestionIndex: session.currentQuestionIndex, questionStartedAt: session.questionStartedAt, questionDeadlineAt: session.questionStartedAt ? new Date(session.questionStartedAt.getTime() + session.quiz.durationSeconds * 1000) : null },
    quiz: { title: session.quiz.title, description: session.quiz.description, secondsPerQuestion: session.quiz.durationSeconds, durationSeconds: session.quiz.durationSeconds, questionCount, lesson: session.quiz.lesson },
    currentQuestion: currentQuestion ? currentQuestion.toJSON() : null,
    attempt: attempt ? { startedAt: attempt.startedAt, submittedAt: attempt.submittedAt, ...(attempt.submittedAt ? { score: attempt.score, correctCount: attempt.correctCount, totalQuestions: attempt.totalQuestions, durationMs: attempt.durationMs } : {}) } : null,
  };
}

async function startAttempt(code, user) {
  const session = await findSession(code);
  if (session.status === 'closed' || session.quiz.status !== 'published') throw ApiError.conflict('This quiz session is closed.', 'SESSION_CLOSED');
  let attempt = await QuizAttempt.findOne({ session: session._id, member: user._id });
  if (attempt?.submittedAt) return { submitted: true, result: resultPayload(attempt) };
  if (!attempt) {
    const count = await Question.countDocuments({ quiz: session.quiz._id });
    if (count === 0) throw ApiError.conflict('This quiz has no questions.', 'QUIZ_EMPTY');
    try { attempt = await QuizAttempt.create({ session: session._id, quiz: session.quiz._id, member: user._id, totalQuestions: count }); }
    catch (error) {
      if (error.code !== 11000) throw error;
      attempt = await QuizAttempt.findOne({ session: session._id, member: user._id });
    }
  }
  if (session.status === 'waiting') return { waiting: true, quiz: { title: session.quiz.title, questionCount: attempt.totalQuestions, secondsPerQuestion: session.quiz.durationSeconds } };
  const questions = await Question.find({ quiz: session.quiz._id }).sort({ position: 1 }).select('prompt options position');
  const currentQuestion = questions[session.currentQuestionIndex];
  if (!currentQuestion) throw ApiError.conflict('The quiz has finished.', 'QUIZ_FINISHED');
  const deadlineAt = new Date(session.questionStartedAt.getTime() + session.quiz.durationSeconds * 1000);
  return {
    submitted: false,
    attempt: { startedAt: attempt.startedAt, deadlineAt, currentQuestionIndex: session.currentQuestionIndex },
    quiz: { title: session.quiz.title, secondsPerQuestion: session.quiz.durationSeconds, questionCount: questions.length },
    currentQuestion: currentQuestion.toJSON(),
    selectedIndex: attempt.answers.find((answer) => String(answer.question) === String(currentQuestion._id))?.selectedIndex ?? -1,
  };
}

async function startLiveSession(code, user, ctx) {
  const waiting = await QuizSession.findOne({ code: code.toUpperCase(), status: 'waiting' });
  if (!waiting) throw ApiError.conflict('This quiz is not waiting to start.', 'SESSION_NOT_WAITING');
  await assertQuizAccess(waiting.quiz, user);
  const now = new Date();
  const session = await QuizSession.findOneAndUpdate({ _id: waiting._id, status: 'waiting' }, { $set: { status: 'active', startedAt: now, questionStartedAt: now, currentQuestionIndex: 0 } }, { new: true });
  if (!session) throw ApiError.conflict('This quiz session has already started.', 'SESSION_ALREADY_STARTED');
  await QuizAttempt.updateMany({ session: session._id, submittedAt: null }, { $set: { startedAt: now } });
  await log(user, 'quiz.session.begin', 'QuizSession', session._id, { code: session.code }, ctx);
  return session;
}

async function recordAnswer(code, questionId, selectedIndex, user) {
  const session = await findSession(code);
  if (session.status !== 'active') throw ApiError.conflict('This quiz session is closed.', 'SESSION_CLOSED');
  const attempt = await QuizAttempt.findOne({ session: session._id, member: user._id });
  if (!attempt || attempt.submittedAt) throw ApiError.conflict('Your attempt is not active.', 'ATTEMPT_NOT_ACTIVE');
  const deadline = session.questionStartedAt.getTime() + session.quiz.durationSeconds * 1000;
  if (Date.now() > deadline + 1500) throw ApiError.conflict('Time for this question has expired.', 'QUESTION_TIME_EXPIRED');
  const question = await Question.findOne({ _id: questionId, quiz: session.quiz._id }).select('+correctIndex');
  if (!question) throw ApiError.badRequest('Question is not part of this quiz.', 'QUESTION_INVALID');
  if (question.position !== session.currentQuestionIndex) throw ApiError.conflict('This question is no longer active.', 'QUESTION_NOT_ACTIVE');
  const existing = attempt.answers.find((answer) => String(answer.question) === String(questionId));
  const responseMs = existing?.responseMs ?? Math.max(0, Date.now() - session.questionStartedAt.getTime());
  if (existing) {
    existing.selectedIndex = selectedIndex;
    existing.isCorrect = question.correctIndex === selectedIndex;
    existing.responseMs = responseMs;
  } else {
    attempt.answers.push({ question: question._id, selectedIndex, isCorrect: question.correctIndex === selectedIndex, responseMs });
  }
  const answered = attempt.answers.filter((answer) => answer.selectedIndex >= 0);
  attempt.correctCount = answered.filter((answer) => answer.isCorrect).length;
  attempt.score = answered.length ? Math.round((attempt.correctCount / answered.length) * 100) : null;
  await attempt.save();
  // Return only an acknowledgement. Correctness is visible to staff on the live board,
  // never in a member's pre-submit response.
  return { saved: true };
}

function resultPayload(attempt) {
  return { score: attempt.score, correctCount: attempt.correctCount, totalQuestions: attempt.totalQuestions, durationMs: attempt.durationMs, submittedAt: attempt.submittedAt };
}

async function advanceQuestion(code, user, ctx) {
  const session = await QuizSession.findOne({ code: code.toUpperCase(), status: 'active' });
  if (!session) throw ApiError.notFound('Active quiz session not found.');
  await assertQuizAccess(session.quiz, user);
  const total = await Question.countDocuments({ quiz: session.quiz });
  const next = session.currentQuestionIndex + 1;
  if (next >= total) {
    const changed = await QuizSession.findOneAndUpdate({ _id: session._id, status: 'active', currentQuestionIndex: session.currentQuestionIndex }, { $set: { status: 'closed', closedAt: new Date(), currentQuestionIndex: total } }, { new: true });
    if (!changed) throw ApiError.conflict('The quiz question has already advanced.', 'QUESTION_ADVANCE_CONFLICT');
    const questions = await Question.find({ quiz: session.quiz }).select('+correctIndex').sort({ position: 1 });
    const attempts = await QuizAttempt.find({ session: session._id, submittedAt: null });
    for (const attempt of attempts) {
      const answersByQuestion = new Map(attempt.answers.map((answer) => [String(answer.question), answer]));
      const graded = questions.map((question) => {
        const answer = answersByQuestion.get(String(question._id));
        return { question: question._id, selectedIndex: answer?.selectedIndex ?? -1, isCorrect: Boolean(answer && answer.selectedIndex >= 0 && answer.selectedIndex === question.correctIndex), responseMs: answer?.responseMs ?? null };
      });
      const correctCount = graded.filter((answer) => answer.isCorrect).length;
      await QuizAttempt.updateOne({ _id: attempt._id, submittedAt: null }, { $set: { answers: graded, correctCount, totalQuestions: total, score: Math.round((correctCount / total) * 100), durationMs: graded.reduce((sum, answer) => sum + (answer.responseMs || 0), 0), submittedAt: new Date() } });
    }
    await log(user, 'quiz.session.finish', 'QuizSession', session._id, { code: session.code }, ctx);
    return { session: changed, finished: true };
  }
  const updated = await QuizSession.findOneAndUpdate({ _id: session._id, status: 'active', currentQuestionIndex: session.currentQuestionIndex }, { $set: { currentQuestionIndex: next, questionStartedAt: new Date() } }, { new: true });
  if (!updated) throw ApiError.conflict('The quiz question has already advanced.', 'QUESTION_ADVANCE_CONFLICT');
  await log(user, 'quiz.question.advance', 'QuizSession', session._id, { code: session.code, questionIndex: next }, ctx);
  return { session: updated, finished: false };
}

async function leaderboard(code, user) {
  const session = await QuizSession.findOne({ code: code.toUpperCase() });
  if (!session) throw ApiError.notFound('Quiz session not found.');
  await assertQuizAccess(session.quiz, user);
  const quiz = await Quiz.findById(session.quiz).select('durationSeconds title');
  const questions = await Question.find({ quiz: session.quiz }).sort({ position: 1 }).select('prompt');
  const currentQuestion = session.status === 'active' ? questions[session.currentQuestionIndex] || null : null;
  const attempts = await QuizAttempt.find({ session: session._id }).populate('member', 'firstName lastName').lean();
  const ranked = attempts.map((attempt) => ({
    name: `${attempt.member?.firstName || ''} ${attempt.member?.lastName || ''}`.trim(),
    score: attempt.score ?? 0,
    correctCount: attempt.correctCount ?? 0,
    answeredCount: attempt.answers.filter((answer) => answer.selectedIndex >= 0).length,
    totalQuestions: attempt.totalQuestions,
    durationMs: attempt.answers.reduce((sum, answer) => sum + (answer.responseMs || 0), 0),
    submittedAt: attempt.submittedAt,
    status: attempt.submittedAt ? 'submitted' : 'in-progress',
  })).sort((a, b) => b.correctCount - a.correctCount || b.answeredCount - a.answeredCount || a.durationMs - b.durationMs || a.name.localeCompare(b.name));
  return { session: { code: session.code, status: session.status, startedAt: session.startedAt, currentQuestionIndex: session.currentQuestionIndex, questionStartedAt: session.questionStartedAt, questionDeadlineAt: session.questionStartedAt ? new Date(session.questionStartedAt.getTime() + (quiz?.durationSeconds || 30) * 1000) : null, totalQuestions: questions.length, secondsPerQuestion: quiz?.durationSeconds, quizTitle: quiz?.title, currentQuestion: currentQuestion?.prompt || null }, leaderboard: ranked.map((entry, index) => ({ ...entry, rank: index + 1 })) };
}

async function closeSession(code, user, ctx) {
  const active = await QuizSession.findOne({ code: code.toUpperCase(), status: { $in: ['waiting', 'active'] } });
  if (!active) throw ApiError.notFound('Open quiz session not found.');
  await assertQuizAccess(active.quiz, user);
  const totalQuestions = await Question.countDocuments({ quiz: active.quiz });
  const session = await QuizSession.findOneAndUpdate({ _id: active._id, status: active.status }, { $set: { status: 'closed', closedAt: new Date(), currentQuestionIndex: totalQuestions } }, { new: true });
  if (!session) throw ApiError.notFound('Open quiz session not found.');
  if (active.status === 'waiting') {
    await log(user, 'quiz.session.cancel', 'QuizSession', session._id, { code: session.code }, ctx);
    return session;
  }
  const questions = await Question.find({ quiz: session.quiz }).select('+correctIndex').sort({ position: 1 });
  const attempts = await QuizAttempt.find({ session: session._id, submittedAt: null });
  for (const attempt of attempts) {
    const answersByQuestion = new Map(attempt.answers.map((answer) => [String(answer.question), answer]));
    const graded = questions.map((question) => {
      const answer = answersByQuestion.get(String(question._id));
      return { question: question._id, selectedIndex: answer?.selectedIndex ?? -1, isCorrect: Boolean(answer && answer.selectedIndex >= 0 && answer.selectedIndex === question.correctIndex), responseMs: answer?.responseMs ?? null };
    });
    const correctCount = graded.filter((answer) => answer.isCorrect).length;
    await QuizAttempt.updateOne({ _id: attempt._id, submittedAt: null }, { $set: { answers: graded, correctCount, totalQuestions: questions.length, score: questions.length ? Math.round((correctCount / questions.length) * 100) : 0, durationMs: graded.reduce((sum, answer) => sum + (answer.responseMs || 0), 0), submittedAt: new Date() } });
  }
  await log(user, 'quiz.session.close', 'QuizSession', session._id, { code: session.code }, ctx);
  return session;
}

async function ownResult(code, user) {
  const session = await QuizSession.findOne({ code: code.toUpperCase() });
  if (!session) throw ApiError.notFound('Quiz session not found.');
  const attempt = await QuizAttempt.findOne({ session: session._id, member: user._id }).populate('quiz', 'title');
  if (!attempt?.submittedAt) throw ApiError.notFound('Quiz result not found.');
  return { ...resultPayload(attempt), quizTitle: attempt.quiz?.title };
}

module.exports = { list, getQuiz, createQuiz, updateQuiz, addQuestion, updateQuestion, deleteQuestion, startSession, startLiveSession, sessionInfo, startAttempt, recordAnswer, advanceQuestion, leaderboard, closeSession, ownResult };
