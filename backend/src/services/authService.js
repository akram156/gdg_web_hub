const User = require('../models/User');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { hashPassword, verifyPassword, DUMMY_HASH } = require('../utils/password');
const { signAccessToken, randomToken, sha256 } = require('../utils/tokens');
const { sendMail } = require('../utils/mailer');
const audit = require('./auditService');

const RESET_TTL_MS = 30 * 60 * 1000;

async function register({ firstName, lastName, email, password }, ctx = {}) {
  const passwordHash = await hashPassword(password);
  let user;
  try {
    user = await User.create({
      firstName,
      lastName,
      email,
      passwordHash,
      role: 'member', // self-registration can never create staff
      status: env.REQUIRE_MEMBER_APPROVAL ? 'pending' : 'active',
    });
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('An account with this email already exists.', 'EMAIL_TAKEN');
    throw err;
  }
  await audit.record({ actor: user._id, action: 'auth.register', entityType: 'User', entityId: user._id, ip: ctx.ip });
  return user;
}

async function login({ email, password }, ctx = {}) {
  const user = await User.findOne({ email }).select('+passwordHash +tokenVersion');
  // Always run one bcrypt comparison so timing does not reveal whether the email exists.
  const valid = await verifyPassword(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !valid) {
    await audit.record({ action: 'auth.login_failed', entityType: 'User', entityId: user?._id, ip: ctx.ip });
    throw ApiError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }
  // Status is only revealed after the password is correct.
  if (user.status === 'pending') {
    throw ApiError.forbidden('Your account is waiting for approval by an administrator.', 'ACCOUNT_PENDING');
  }
  if (user.status === 'deactivated') {
    throw ApiError.forbidden('This account has been deactivated. Contact an administrator.', 'ACCOUNT_DEACTIVATED');
  }

  user.lastLoginAt = new Date();
  await user.save();
  await audit.record({ actor: user._id, action: 'auth.login', entityType: 'User', entityId: user._id, ip: ctx.ip });
  return { user, token: signAccessToken(user) };
}

// Signing out revokes every token issued to this account.
async function logout(user, ctx = {}) {
  await User.updateOne({ _id: user._id }, { $inc: { tokenVersion: 1 } });
  await audit.record({ actor: user._id, action: 'auth.logout', entityType: 'User', entityId: user._id, ip: ctx.ip });
}

async function changePassword(userId, { currentPassword, newPassword }, ctx = {}) {
  const user = await User.findById(userId).select('+passwordHash +tokenVersion');
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    throw ApiError.badRequest('Current password is incorrect.', 'WRONG_PASSWORD');
  }
  user.passwordHash = await hashPassword(newPassword);
  user.tokenVersion += 1; // signs out other devices
  await user.save();
  await audit.record({ actor: user._id, action: 'auth.password_changed', entityType: 'User', entityId: user._id, ip: ctx.ip });
  return { user, token: signAccessToken(user) };
}

// Always resolves the same way so the endpoint cannot be used to discover registered emails.
async function forgotPassword({ email }, ctx = {}) {
  const user = await User.findOne({ email, status: 'active' });
  if (!user) return;
  const token = randomToken();
  user.passwordResetTokenHash = sha256(token);
  user.passwordResetExpires = new Date(Date.now() + RESET_TTL_MS);
  await user.save();

  const link = `${env.CLIENT_ORIGINS[0]}/reset-password?token=${token}`;
  await sendMail({
    to: user.email,
    subject: 'Reset your GDG Web Hub password',
    text: `Use this link within 30 minutes to choose a new password:\n\n${link}\n\nIf you did not ask for this, you can ignore this email.`,
  });
  await audit.record({ actor: user._id, action: 'auth.password_reset_requested', entityType: 'User', entityId: user._id, ip: ctx.ip });
}

async function resetPassword({ token, password }, ctx = {}) {
  const user = await User.findOne({
    passwordResetTokenHash: sha256(token),
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpires +tokenVersion');
  if (!user) throw ApiError.badRequest('This reset link is invalid or has expired.', 'RESET_TOKEN_INVALID');

  user.passwordHash = await hashPassword(password);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  user.tokenVersion += 1;
  await user.save();
  await audit.record({ actor: user._id, action: 'auth.password_reset', entityType: 'User', entityId: user._id, ip: ctx.ip });
}

module.exports = { register, login, logout, changePassword, forgotPassword, resetPassword };
