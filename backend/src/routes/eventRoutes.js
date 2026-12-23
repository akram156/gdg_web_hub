const router = require('express').Router();
const { z } = require('zod');
const ctrl = require('../controllers/eventController');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { objectId } = require('../validators/common');

const body = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(3000).default(''),
  startsAt: z.coerce.date().nullable().default(null),
  endsAt: z.coerce.date().nullable().optional(),
  location: z.string().trim().min(1).max(160),
}).strict();
const patch = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(3000).optional(),
  startsAt: z.coerce.date().nullable().optional(),
  endsAt: z.coerce.date().nullable().optional(),
  location: z.string().trim().min(1).max(160).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required');

router.use(authenticate);
router.get('/member', authorize('member'), ctrl.memberList);
router.get('/', authorize('admin', 'mentor'), ctrl.listAll);
router.post('/', authorize('admin'), validate({ body }), ctrl.create);
router.patch('/:id', authorize('admin'), validate({ params: z.object({ id: objectId }), body: patch }), ctrl.update);
router.delete('/:id', authorize('admin'), validate({ params: z.object({ id: objectId }) }), ctrl.remove);

module.exports = router;
