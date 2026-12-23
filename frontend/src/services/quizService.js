import { request } from './api';

export const listQuizzes = () => request({ method: 'GET', url: '/quizzes' }).then((r) => r.data);
export const getQuiz = (id) => request({ method: 'GET', url: `/quizzes/${id}` }).then((r) => r.data);
export const createQuiz = (data) => request({ method: 'POST', url: '/quizzes', data }).then((r) => r.data.quiz);
export const updateQuiz = (id, data) => request({ method: 'PATCH', url: `/quizzes/${id}`, data }).then((r) => r.data.quiz);
export const addQuestion = (id, data) => request({ method: 'POST', url: `/quizzes/${id}/questions`, data }).then((r) => r.data.question);
export const deleteQuestion = (id, questionId) => request({ method: 'DELETE', url: `/quizzes/${id}/questions/${questionId}` });
export const startQuizSession = (id) => request({ method: 'POST', url: `/quizzes/${id}/sessions` }).then((r) => r.data);
export const beginLiveQuizSession = (code) => request({ method: 'POST', url: `/quizzes/sessions/${code}/begin` }).then((r) => r.data.session);
export const getSessionInfo = (code) => request({ method: 'GET', url: `/quizzes/sessions/${code}` }).then((r) => r.data);
export const startAttempt = (code) => request({ method: 'POST', url: `/quizzes/sessions/${code}/start` }).then((r) => r.data);
export const recordQuizAnswer = (code, questionId, selectedIndex) => request({ method: 'PUT', url: `/quizzes/sessions/${code}/answer`, data: { questionId, selectedIndex } });
export const submitAttempt = (code, answers) => request({ method: 'POST', url: `/quizzes/sessions/${code}/submit`, data: { answers } }).then((r) => r.data.result);
export const getLeaderboard = (code) => request({ method: 'GET', url: `/quizzes/sessions/${code}/leaderboard` }).then((r) => r.data);
export const advanceQuizQuestion = (code) => request({ method: 'POST', url: `/quizzes/sessions/${code}/advance` }).then((r) => r.data);
export const closeQuizSession = (code) => request({ method: 'POST', url: `/quizzes/sessions/${code}/close` });
