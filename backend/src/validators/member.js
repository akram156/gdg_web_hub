const { z } = require('zod');
const User = require('../models/User');
const { objectId, email, password, name, profilePicture } = require('./common');

const idParam = z.object({ id: objectId });

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  role: z.enum(User.ROLES).optional(),
  status: z.enum(User.STATUSES).optional(),
  level: z.enum(User.LEVELS).optional(),
  sort: z.enum(['newest', 'oldest', 'name']).default('newest'),
});

const mentorPermissions = z
  .object({ canPublishChallenges: z.boolean() })
  .partial()
  .strict();

const createMember = z
  .object({
    firstName: name,
    lastName: name,
    email,
    password,
    role: z.enum(User.ROLES).default('member'),
    status: z.enum(User.STATUSES).default('active'),
    learningLevel: z.enum(User.LEVELS).default('beginner'),
    mentorPermissions: mentorPermissions.optional(),
    mentorCourses: z.array(objectId).max(50).default([]),
  })
  .strict();

// Admins may change everything except credentials.
const adminUpdate = z
  .object({
    firstName: name,
    lastName: name,
    email,
    role: z.enum(User.ROLES),
    status: z.enum(User.STATUSES),
    learningLevel: z.enum(User.LEVELS),
    profilePicture,
    mentorPermissions,
    mentorCourses: z.array(objectId).max(50),
  })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'Provide at least one field to update');

// Members editing their own profile: strict, so attempts to send `role` or `status` are rejected.
const selfUpdate = z
  .object({ firstName: name, lastName: name, profilePicture })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'Provide at least one field to update');

module.exports = { idParam, listQuery, createMember, adminUpdate, selfUpdate };
