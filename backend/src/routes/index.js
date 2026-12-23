const router = require('express').Router();

router.get('/health', (_req, res) => res.json({ success: true, data: { status: 'ok' } }));
router.use('/auth', require('./authRoutes'));
router.use('/members', require('./memberRoutes'));
router.use('/courses', require('./courseRoutes'));
router.use('/quizzes', require('./quizRoutes'));
router.use('/attendance', require('./attendanceRoutes'));
router.use('/leaderboard', require('./leaderboardRoutes'));
router.use('/workshops', require('./workshopRoutes'));
router.use('/events', require('./eventRoutes'));
router.use('/uploads', require('./uploadRoutes'));
// Later phases mount: /challenges, /submissions, /scoring, /analytics ...

module.exports = router;
