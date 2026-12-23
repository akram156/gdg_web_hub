const router = require('express').Router();
const ctrl = require('../controllers/memberController');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const ApiError = require('../utils/ApiError');
const v = require('../validators/member');

// Staff roles listed here may act on any member; everyone else may only act on themselves.
const staffOrSelf = (...roles) => (req, _res, next) =>
  roles.includes(req.user.role) || String(req.user._id) === req.params.id ? next() : next(ApiError.forbidden());

router.use(authenticate);

router.get('/', authorize('admin', 'mentor'), validate({ query: v.listQuery }), ctrl.list);
router.get('/stats', authorize('admin', 'mentor'), ctrl.stats);
router.post('/', authorize('admin'), validate({ body: v.createMember }), ctrl.create);

router.get('/:id', validate({ params: v.idParam }), staffOrSelf('admin', 'mentor'), ctrl.get);

// Admins can edit anything except credentials; everyone else only their own name and picture.
router.patch(
  '/:id',
  validate({ params: v.idParam }),
  staffOrSelf('admin'),
  validate((req) => ({ body: req.user.role === 'admin' ? v.adminUpdate : v.selfUpdate })),
  ctrl.update
);

module.exports = router;
