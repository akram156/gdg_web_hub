const router = require('express').Router();
const { z } = require('zod');
const ctrl = require('../controllers/courseController');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const v = require('../validators/course');
const progressBody = z.object({ value: z.boolean() }).strict();

router.use(authenticate);
router.get('/bookmarks', ctrl.bookmarks);
router.get('/', ctrl.list);
router.post('/', authorize('admin'), validate({ body: v.courseBody }), ctrl.createCourse);
router.get('/:id', validate({ params: v.params }), ctrl.detail);
router.patch('/:id', authorize('admin', 'mentor'), validate({ params: v.params, body: v.courseBody.partial() }), ctrl.updateCourse);
router.post('/:id/enroll', validate({ params: v.params }), ctrl.enroll);
router.post('/:id/lessons', authorize('admin', 'mentor'), validate({ params: v.params, body: v.lessonBody }), ctrl.createLesson);
router.patch('/:id/lessons/:lessonId', authorize('admin', 'mentor'), validate({ params: v.params.extend({ lessonId: v.params.shape.id }), body: v.lessonBody.partial() }), ctrl.updateLesson);
router.delete('/:id/lessons/:lessonId', authorize('admin', 'mentor'), validate({ params: v.params.extend({ lessonId: v.params.shape.id }) }), ctrl.deleteLesson);
router.post('/:id/resources', authorize('admin', 'mentor'), validate({ params: v.params, body: v.resourceBody }), ctrl.addResource);
router.patch('/:id/lessons/:lessonId/progress', validate({ params: v.params.extend({ lessonId: v.params.shape.id }), body: progressBody }), ctrl.progress('completedAt'));
router.patch('/:id/lessons/:lessonId/bookmark', validate({ params: v.params.extend({ lessonId: v.params.shape.id }), body: progressBody }), ctrl.progress('bookmarkedAt'));

module.exports = router;
