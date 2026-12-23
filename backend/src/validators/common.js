const { z } = require('zod');

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(254);

// bcrypt only uses the first 72 bytes, so longer passwords are rejected rather than truncated.
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

const name = z.string().trim().min(1, 'Required').max(60);

const profilePicture = z
  .string()
  .trim()
  .url('Enter a valid URL')
  .max(500)
  .refine((v) => v.startsWith('https://'), 'Image URL must use https')
  .nullable();

module.exports = { objectId, email, password, name, profilePicture };
