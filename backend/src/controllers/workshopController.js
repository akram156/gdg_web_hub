const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const service = require('../services/workshopService');
const ctx = (req) => ({ ip: req.ip });

exports.listAll = asyncHandler(async (req, res) => ok(res, { workshops: await service.listAll(req.user) }));
exports.upcoming = asyncHandler(async (_req, res) => ok(res, { workshops: await service.listUpcoming() }));
exports.mentors = asyncHandler(async (_req, res) => ok(res, { mentors: await service.mentors() }));
exports.create = asyncHandler(async (req, res) => created(res, { workshop: await service.create(req.body, req.user, ctx(req)) }));
exports.update = asyncHandler(async (req, res) => ok(res, { workshop: await service.update(req.params.id, req.body, req.user, ctx(req)) }));
exports.remove = asyncHandler(async (req, res) => { await service.remove(req.params.id, req.user, ctx(req)); ok(res, { deleted: true }); });
