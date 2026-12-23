const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const service = require('../services/eventService');
const ctx = (req) => ({ ip: req.ip });

exports.listAll = asyncHandler(async (_req, res) => ok(res, { events: await service.listAll() }));
exports.memberList = asyncHandler(async (_req, res) => ok(res, { events: await service.listMemberEvents() }));
exports.create = asyncHandler(async (req, res) => created(res, { event: await service.create(req.body, req.user, ctx(req)) }));
exports.update = asyncHandler(async (req, res) => ok(res, { event: await service.update(req.params.id, req.body, req.user, ctx(req)) }));
exports.remove = asyncHandler(async (req, res) => { await service.remove(req.params.id, req.user, ctx(req)); ok(res, { deleted: true }); });
