const { z } = require('zod');
const { email, password, name } = require('./common');

const register = z
  .object({ firstName: name, lastName: name, email, password })
  .strict();

const login = z.object({ email, password: z.string().min(1).max(200) }).strict();

const changePassword = z
  .object({ currentPassword: z.string().min(1).max(200), newPassword: password })
  .strict();

const forgotPassword = z.object({ email }).strict();

const resetPassword = z
  .object({ token: z.string().regex(/^[a-f\d]{64}$/i, 'Invalid reset token'), password })
  .strict();

module.exports = { register, login, changePassword, forgotPassword, resetPassword };
