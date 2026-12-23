const { z } = require('zod');
const { objectId } = require('./common');

const params = z.object({ id: objectId });
const courseBody = z.object({
  title: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().min(1).max(3000),
  thumbnail: z.string().url().max(1000).refine((value) => value.startsWith('https://'), 'Thumbnail must use https').nullable().optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
}).strict();
const lessonBody = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).optional(),
  position: z.number().int().min(0),
  videoUrl: z.string().url().max(1000).refine((value) => value.startsWith('https://'), 'Video URL must use https').nullable().optional(),
  content: z.string().max(30000).optional(),
}).strict();
const resourceBody = z.object({
  title: z.string().trim().min(2).max(160),
  url: z.string().url().max(1000).refine((value) => value.startsWith('https://'), 'Resource URL must use https'),
  format: z.enum(['pdf', 'link']).default('pdf'),
  lesson: objectId.nullable().optional(),
}).strict();

module.exports = { params, courseBody, lessonBody, resourceBody };
