import { request } from './api';

export const leaderboardCourses = () => request({ method: 'GET', url: '/leaderboard/courses' }).then((r) => r.data.courses);
export const getCourseLeaderboard = (courseId) => request({ method: 'GET', url: `/leaderboard/courses/${courseId}` }).then((r) => r.data);
