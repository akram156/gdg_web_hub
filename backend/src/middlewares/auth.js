const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { verifyAccessToken } = require('../utils/tokens');
const User = require('../models/User');

// Verifies the bearer token, then loads the user fresh from the database so that role,
// status and tokenVersion changes apply immediately.
const authenticate = asyncHandler(async (req, _res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized();

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw ApiError.unauthorized('Your session has expired. Please sign in again.', 'TOKEN_INVALID');
  }

  const user = await User.findById(payload.sub).select('+tokenVersion');
  if (!user || user.tokenVersion !== payload.tv) {
    throw ApiError.unauthorized('Your session is no longer valid. Please sign in again.', 'TOKEN_INVALID');
  }
  if (user.status !== 'active') {
    throw ApiError.forbidden('This account is not active.', `ACCOUNT_${user.status.toUpperCase()}`);
  }

  req.user = user;
  next();
});

// Role gate. Always mount after `authenticate`.
const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
  next();
};

module.exports = { authenticate, authorize };
