const router = require('express').Router();
const crypto = require('crypto');
const { z } = require('zod');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');
const { ok } = require('../utils/response');

router.use(authenticate, authorize('admin', 'mentor'));
router.post('/cloudinary/sign', validate({ body: z.object({ purpose: z.enum(['thumbnail', 'resource']) }).strict() }), asyncHandler(async (req, res) => {
  const { CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: secret } = env;
  if (!cloudName || !apiKey || !secret) throw ApiError.badRequest('Cloudinary uploads are not configured.', 'UPLOADS_NOT_CONFIGURED');
  const purpose = req.body.purpose;
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = purpose === 'thumbnail' ? 'gdg-web-hub/course-thumbnails' : 'gdg-web-hub/course-resources';
  // Cloudinary stores ordinary PDFs as image assets. Raw is only needed for
  // password-protected PDFs and can make normal PDF delivery fail.
  const publicId = crypto.randomBytes(16).toString('hex');
  const allowedFormats = purpose === 'thumbnail' ? 'jpg,jpeg,png,webp' : 'pdf';
  const params = { allowed_formats: allowedFormats, folder, public_id: publicId, timestamp };
  const toSign = Object.keys(params).sort().map((key) => `${key}=${params[key]}`).join('&');
  const signature = crypto.createHash('sha1').update(toSign + secret).digest('hex');
  ok(res, { cloudName, apiKey, signature, timestamp, folder, publicId, allowedFormats, resourceType: 'image' });
}));

module.exports = router;
