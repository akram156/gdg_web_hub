const ApiError = require('./ApiError');

const isAdmin = (user) => user?.role === 'admin';
const assignedCourseIds = (user) => (user?.role === 'mentor' ? (user.mentorCourses || []).map(String) : []);
const canAccessCourse = (user, courseId) => isAdmin(user) || assignedCourseIds(user).includes(String(courseId));

function assertCourseAccess(user, courseId) {
  if (!canAccessCourse(user, courseId)) throw ApiError.forbidden('You can only access courses assigned to your mentor account.', 'COURSE_NOT_ASSIGNED');
}

function courseFilter(user, field = '_id') {
  return isAdmin(user) ? {} : { [field]: { $in: assignedCourseIds(user) } };
}

module.exports = { isAdmin, assignedCourseIds, canAccessCourse, assertCourseAccess, courseFilter };
