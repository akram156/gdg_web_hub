const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const authService = require('../services/authService');
const env = require('../config/env');

const ctx = (req) => ({ ip: req.ip });

exports.register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body, ctx(req));
  created(res, {
    user,
    message: env.REQUIRE_MEMBER_APPROVAL
      ? 'Account created. An administrator needs to approve it before you can sign in.'
      : 'Account created. You can sign in now.',
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { user, token } = await authService.login(req.body, ctx(req));
  ok(res, { user, token });
});

exports.logout = asyncHandler(async (req, res) => {
  await authService.logout(req.user, ctx(req));
  ok(res, { message: 'Signed out.' });
});

exports.me = asyncHandler(async (req, res) => ok(res, { user: req.user }));

exports.changePassword = asyncHandler(async (req, res) => {
  const { user, token } = await authService.changePassword(req.user._id, req.body, ctx(req));
  ok(res, { user, token, message: 'Password updated.' });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  await authService.forgotPassword(req.body, ctx(req));
  ok(res, { message: 'If an active account exists for that email, a reset link has been sent.' });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body, ctx(req));
  ok(res, { message: 'Password updated. You can sign in with your new password.' });
});
