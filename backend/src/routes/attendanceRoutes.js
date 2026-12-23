const router = require('express').Router();
const { z } = require('zod');
const ctrl = require('../controllers/attendanceController');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const id = z.string().regex(/^[a-f\d]{24}$/i);
const code = z.string().regex(/^[A-F\d]{16}$/i);
const staff = [authenticate, authorize('admin', 'mentor')];

router.use(authenticate);
router.get('/mine', authorize('member'), ctrl.mine);
router.post('/check-in/:code', authorize('member'), validate({ params: z.object({ code }) }), ctrl.scan);
router.get('/courses', ...staff, ctrl.courses);
router.get('/courses/:courseId/weeks', ...staff, validate({ params: z.object({ courseId: id }) }), ctrl.weeks);
router.get('/courses/:courseId/analytics', ...staff, validate({ params: z.object({ courseId: id }) }), ctrl.analytics);
router.post('/courses/:courseId/weeks', ...staff, validate({ params: z.object({ courseId: id }), body: z.object({ label: z.string().trim().min(1).max(80) }).strict() }), ctrl.createWeek);
router.get('/weeks/:weekId', ...staff, validate({ params: z.object({ weekId: id }) }), ctrl.roster);
router.post('/weeks/:weekId/session', ...staff, validate({ params: z.object({ weekId: id }) }), ctrl.start);
router.post('/weeks/:weekId/close', ...staff, validate({ params: z.object({ weekId: id }) }), ctrl.close);
router.patch('/weeks/:weekId/members/:memberId', ...staff, validate({ params: z.object({ weekId: id, memberId: id }), body: z.object({ status: z.enum(['present', 'absent']) }).strict() }), ctrl.edit);

module.exports = router;
