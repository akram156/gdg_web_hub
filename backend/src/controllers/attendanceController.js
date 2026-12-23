const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const service = require('../services/attendanceService');
const ctx = (req) => ({ ip: req.ip });

exports.courses = asyncHandler(async (req, res) => ok(res, { courses: await service.listCourses(req.user) }));
exports.weeks = asyncHandler(async (req, res) => ok(res, await service.listWeeks(req.params.courseId, req.user)));
exports.analytics = asyncHandler(async (req, res) => ok(res, await service.weeklyAnalytics(req.params.courseId, req.user)));
exports.createWeek = asyncHandler(async (req, res) => created(res, { week: await service.createWeek(req.params.courseId, req.body.label, req.user, ctx(req)) }));
exports.roster = asyncHandler(async (req, res) => ok(res, await service.roster(req.params.weekId, req.user)));
exports.start = asyncHandler(async (req, res) => created(res, { session: await service.startSession(req.params.weekId, req.user, ctx(req)) }));
exports.scan = asyncHandler(async (req, res) => ok(res, await service.scan(req.params.code, req.user, ctx(req))));
exports.close = asyncHandler(async (req, res) => ok(res, { session: await service.closeSession(req.params.weekId, req.user, ctx(req)) }));
exports.edit = asyncHandler(async (req, res) => ok(res, { attendance: await service.editRecord(req.params.weekId, req.params.memberId, req.body.status, req.user, ctx(req)) }));
exports.mine = asyncHandler(async (req, res) => ok(res, await service.memberSummary(req.user._id)));
