const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const service = require('../services/courseService');
const ctx = (req) => ({ ip: req.ip });

exports.list = asyncHandler(async (req, res) => ok(res, { courses: await service.list(req.user) }));
exports.detail = asyncHandler(async (req, res) => ok(res, await service.detail(req.params.id, req.user)));
exports.createCourse = asyncHandler(async (req, res) => created(res, { course: await service.createCourse(req.body, req.user, ctx(req)) }));
exports.updateCourse = asyncHandler(async (req, res) => ok(res, { course: await service.updateCourse(req.params.id, req.body, req.user, ctx(req)) }));
exports.createLesson = asyncHandler(async (req, res) => created(res, { lesson: await service.createLesson(req.params.id, req.body, req.user, ctx(req)) }));
exports.updateLesson = asyncHandler(async (req, res) => ok(res, { lesson: await service.updateLesson(req.params.id, req.params.lessonId, req.body, req.user, ctx(req)) }));
exports.deleteLesson = asyncHandler(async (req, res) => { await service.removeLesson(req.params.id, req.params.lessonId, req.user, ctx(req)); ok(res, { deleted: true }); });
exports.addResource = asyncHandler(async (req, res) => created(res, { resource: await service.addResource(req.params.id, req.body, req.user, ctx(req)) }));
exports.enroll = asyncHandler(async (req, res) => ok(res, await service.enroll(req.params.id, req.user)));
exports.progress = (field) => asyncHandler(async (req, res) => ok(res, await service.setProgress(req.params.id, req.params.lessonId, req.user, field, req.body.value)));
exports.bookmarks = asyncHandler(async (req, res) => ok(res, { bookmarks: await service.bookmarks(req.user) }));
