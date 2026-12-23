const ApiError = require('../utils/ApiError');

// validate({ body, query, params }) or validate((req) => ({ ... })) for role-dependent schemas.
// Parsed (and stripped/coerced) values replace the originals.
const validate = (schemas) => (req, _res, next) => {
  try {
    const resolved = typeof schemas === 'function' ? schemas(req) : schemas;
    for (const part of ['params', 'query', 'body']) {
      if (!resolved[part]) continue;
      const result = resolved[part].safeParse(req[part] ?? {});
      if (!result.success) {
        throw ApiError.badRequest(
          'Validation failed',
          'VALIDATION_ERROR',
          result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }))
        );
      }
      req[part] = result.data;
    }
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = validate;
