const { z } = require('zod');
const { objectId } = require('./common');

const idParams = z.object({ id: objectId });
const questionParams = idParams.extend({ questionId: objectId });
const sessionParams = z.object({ code: z.string().regex(/^[A-Z0-9]{6,10}$/) });
const quizBody = z.object({
  lesson: objectId,
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).optional(),
  durationSeconds: z.number().int().min(5).max(600).default(30),
}).strict();
const quizPatch = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(2000).optional(),
  durationSeconds: z.number().int().min(5).max(600).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required');
const questionBody = z.object({
  prompt: z.string().trim().min(2).max(1000),
  options: z.array(z.string().trim().min(1).max(300)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().trim().max(1000).optional(),
}).strict();
const singleAnswerBody = z.object({ questionId: objectId, selectedIndex: z.number().int().min(0).max(3) }).strict();

module.exports = { idParams, questionParams, sessionParams, quizBody, quizPatch, questionBody, singleAnswerBody };
