const router = require('express').Router();
const { z } = require('zod');
const ctrl = require('../controllers/workshopController');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { objectId } = require('../validators/common');

const body = z.object({
  course: objectId,
  scheduledAt: z.coerce.date(),
  mentor: objectId,
  labNumber: z.string().trim().min(1).max(30),
}).strict();
const patch = z.object({
  scheduledAt: z.coerce.date().optional(),
  mentor: objectId.optional(),
  labNumber: z.string().trim().min(1).max(30).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required');

router.use(authenticate);
router.get('/upcoming', authorize('member'), ctrl.upcoming);
router.get('/', authorize('admin', 'mentor'), ctrl.listAll);
router.get('/mentors', authorize('admin', 'mentor'), ctrl.mentors);
router.post('/', authorize('admin'), validate({ body }), ctrl.create);
router.patch('/:id', authorize('admin'), validate({ params: z.object({ id: objectId }), body: patch }), ctrl.update);
router.delete('/:id', authorize('admin'), validate({ params: z.object({ id: objectId }) }), ctrl.remove);

module.exports = router;
