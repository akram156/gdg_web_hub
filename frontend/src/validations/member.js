import { z } from 'zod';
import { passwordRule } from './auth';

const base = {
  firstName: z.string().trim().min(1, 'Required').max(60),
  lastName: z.string().trim().min(1, 'Required').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  role: z.enum(['member', 'mentor', 'admin']),
  status: z.enum(['pending', 'active', 'deactivated']),
  learningLevel: z.enum(['beginner', 'intermediate', 'advanced']),
  canPublishChallenges: z.boolean(),
  mentorCourses: z.array(z.string()).default([]),
};

const requireMentorCourse = (values, ctx) => {
  if (values.role === 'mentor' && values.mentorCourses.length === 0) ctx.addIssue({ code: 'custom', path: ['mentorCourses'], message: 'Assign at least one course to this mentor.' });
};

export const createMemberSchema = z.object({ ...base, password: passwordRule }).superRefine(requireMentorCourse);
export const editMemberSchema = z.object(base).superRefine(requireMentorCourse);
