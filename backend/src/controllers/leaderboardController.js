const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');
const service = require('../services/leaderboardService');

exports.courses = asyncHandler(async (req, res) => ok(res, { courses: await service.courses(req.user) }));
exports.course = asyncHandler(async (req, res) => ok(res, await service.courseLeaderboard(req.params.courseId, req.user)));
