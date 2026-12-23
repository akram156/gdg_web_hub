import { request } from './api';

export const attendanceCourses = () => request({ method: 'GET', url: '/attendance/courses' }).then((r) => r.data.courses);
export const attendanceWeeks = (courseId) => request({ method: 'GET', url: `/attendance/courses/${courseId}/weeks` }).then((r) => r.data);
export const weeklyAttendanceAnalytics = (courseId) => request({ method: 'GET', url: `/attendance/courses/${courseId}/analytics` }).then((r) => r.data);
export const createAttendanceWeek = (courseId, label) => request({ method: 'POST', url: `/attendance/courses/${courseId}/weeks`, data: { label } }).then((r) => r.data.week);
export const attendanceRoster = (weekId) => request({ method: 'GET', url: `/attendance/weeks/${weekId}` }).then((r) => r.data);
export const openAttendance = (weekId) => request({ method: 'POST', url: `/attendance/weeks/${weekId}/session` }).then((r) => r.data.session);
export const closeAttendance = (weekId) => request({ method: 'POST', url: `/attendance/weeks/${weekId}/close` }).then((r) => r.data.session);
export const editAttendance = (weekId, memberId, status) => request({ method: 'PATCH', url: `/attendance/weeks/${weekId}/members/${memberId}`, data: { status } });
export const checkInAttendance = (code) => request({ method: 'POST', url: `/attendance/check-in/${code}` }).then((r) => r.data);
export const myAttendance = () => request({ method: 'GET', url: '/attendance/mine' }).then((r) => r.data);
