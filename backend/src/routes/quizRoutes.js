const router = require('express').Router();
const ctrl = require('../controllers/quizController');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const v = require('../validators/quiz');

router.use(authenticate);
router.get('/', ctrl.list);

router.get('/sessions/:code/leaderboard', authorize('admin', 'mentor'), validate({ params: v.sessionParams }), ctrl.leaderboard);
router.post('/sessions/:code/begin', authorize('admin', 'mentor'), validate({ params: v.sessionParams }), ctrl.startLiveSession);
router.post('/sessions/:code/advance', authorize('admin', 'mentor'), validate({ params: v.sessionParams }), ctrl.advanceQuestion);
router.post('/sessions/:code/close', authorize('admin', 'mentor'), validate({ params: v.sessionParams }), ctrl.closeSession);
router.get('/sessions/:code/result', authorize('member'), validate({ params: v.sessionParams }), ctrl.result);
router.get('/sessions/:code', authorize('member'), validate({ params: v.sessionParams }), ctrl.sessionInfo);
router.post('/sessions/:code/start', authorize('member'), validate({ params: v.sessionParams }), ctrl.startAttempt);
router.put('/sessions/:code/answer', authorize('member'), validate({ params: v.sessionParams, body: v.singleAnswerBody }), ctrl.recordAnswer);

router.post('/', authorize('admin', 'mentor'), validate({ body: v.quizBody }), ctrl.create);
router.get('/:id', authorize('admin', 'mentor'), validate({ params: v.idParams }), ctrl.get);
router.patch('/:id', authorize('admin', 'mentor'), validate({ params: v.idParams, body: v.quizPatch }), ctrl.update);
router.post('/:id/questions', authorize('admin', 'mentor'), validate({ params: v.idParams, body: v.questionBody }), ctrl.addQuestion);
router.patch('/:id/questions/:questionId', authorize('admin', 'mentor'), validate({ params: v.questionParams, body: v.questionBody.partial() }), ctrl.updateQuestion);
router.delete('/:id/questions/:questionId', authorize('admin', 'mentor'), validate({ params: v.questionParams }), ctrl.deleteQuestion);
router.post('/:id/sessions', authorize('admin', 'mentor'), validate({ params: v.idParams }), ctrl.startSession);

module.exports = router;
