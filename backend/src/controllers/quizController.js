const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const env = require('../config/env');
const service = require('../services/quizService');
const ctx = (req) => ({ ip: req.ip });

exports.list = asyncHandler(async (req, res) => ok(res, await service.list(req.user)));
exports.get = asyncHandler(async (req, res) => ok(res, await service.getQuiz(req.params.id, req.user)));
exports.create = asyncHandler(async (req, res) => created(res, { quiz: await service.createQuiz(req.body, req.user, ctx(req)) }));
exports.update = asyncHandler(async (req, res) => ok(res, { quiz: await service.updateQuiz(req.params.id, req.body, req.user, ctx(req)) }));
exports.addQuestion = asyncHandler(async (req, res) => created(res, { question: await service.addQuestion(req.params.id, req.body, req.user, ctx(req)) }));
exports.updateQuestion = asyncHandler(async (req, res) => ok(res, { question: await service.updateQuestion(req.params.id, req.params.questionId, req.body, req.user, ctx(req)) }));
exports.deleteQuestion = asyncHandler(async (req, res) => { await service.deleteQuestion(req.params.id, req.params.questionId, req.user, ctx(req)); ok(res, { deleted: true }); });
exports.startSession = asyncHandler(async (req, res) => {
  const session = await service.startSession(req.params.id, req.user, ctx(req));
  const baseUrl = env.CLIENT_URL.split(',')[0].trim().replace(/\/$/, '');
  created(res, { session, joinUrl: `${baseUrl}/join/${session.code}` });
});
exports.startLiveSession = asyncHandler(async (req, res) => ok(res, { session: await service.startLiveSession(req.params.code, req.user, ctx(req)) }));
exports.sessionInfo = asyncHandler(async (req, res) => ok(res, await service.sessionInfo(req.params.code, req.user)));
exports.startAttempt = asyncHandler(async (req, res) => ok(res, await service.startAttempt(req.params.code, req.user)));
exports.recordAnswer = asyncHandler(async (req, res) => ok(res, await service.recordAnswer(req.params.code, req.body.questionId, req.body.selectedIndex, req.user)));
exports.leaderboard = asyncHandler(async (req, res) => ok(res, await service.leaderboard(req.params.code, req.user)));
exports.advanceQuestion = asyncHandler(async (req, res) => ok(res, await service.advanceQuestion(req.params.code, req.user, ctx(req))));
exports.closeSession = asyncHandler(async (req, res) => ok(res, { session: await service.closeSession(req.params.code, req.user, ctx(req)) }));
exports.result = asyncHandler(async (req, res) => ok(res, { result: await service.ownResult(req.params.code, req.user) }));
