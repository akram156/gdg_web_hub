const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const memberService = require('../services/memberService');

const ctx = (req) => ({ ip: req.ip });

exports.list = asyncHandler(async (req, res) => {
  const { items, meta } = await memberService.list(req.query);
  ok(res, items, meta);
});

exports.stats = asyncHandler(async (_req, res) => ok(res, await memberService.stats()));

exports.get = asyncHandler(async (req, res) => ok(res, { user: await memberService.getById(req.params.id) }));

exports.create = asyncHandler(async (req, res) => {
  created(res, { user: await memberService.create(req.body, req.user, ctx(req)) });
});

exports.update = asyncHandler(async (req, res) => {
  ok(res, { user: await memberService.update(req.params.id, req.body, req.user, ctx(req)) });
});
