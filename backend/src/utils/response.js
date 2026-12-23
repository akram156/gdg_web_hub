// Every successful response: { success: true, data, meta? }
// Every failure (see errorHandler): { success: false, error: { code, message, details? } }
function ok(res, data, meta, status = 200) {
  const body = { success: true, data };
  if (meta) body.meta = meta;
  return res.status(status).json(body);
}
const created = (res, data) => ok(res, data, undefined, 201);
const pageMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});
module.exports = { ok, created, pageMeta };
