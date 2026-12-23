const router = require('express').Router();
const { z } = require('zod');
const ctrl = require('../controllers/leaderboardController');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('admin', 'mentor'));
router.get('/courses', ctrl.courses);
router.get('/courses/:courseId', validate({ params: z.object({ courseId: z.string().regex(/^[a-f\d]{24}$/i) }) }), ctrl.course);

module.exports = router;
