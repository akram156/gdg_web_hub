const Course = require('../models/Course');
const Enrollment = require('../models/CourseEnrollment');
const Lesson = require('../models/Lesson');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const ApiError = require('../utils/ApiError');
const { isAdmin, assertCourseAccess, assignedCourseIds } = require('../utils/courseAccess');

async function courses(user) {
  const courseFilter = isAdmin(user) ? {} : { _id: { $in: assignedCourseIds(user) } };
  const enrollmentFilter = isAdmin(user) ? {} : { course: { $in: assignedCourseIds(user) } };
  const [rows, enrollments] = await Promise.all([
    Course.find(courseFilter).sort({ title: 1 }).select('title status').lean(),
    Enrollment.aggregate([{ $match: enrollmentFilter }, { $group: { _id: '$course', count: { $sum: 1 } } }]),
  ]);
  const countByCourse = new Map(enrollments.map((row) => [String(row._id), row.count]));
  return rows.map((course) => ({ id: String(course._id), title: course.title, status: course.status, enrolledCount: countByCourse.get(String(course._id)) || 0 }));
}

async function courseLeaderboard(courseId, user) {
  assertCourseAccess(user, courseId);
  const course = await Course.findById(courseId).select('title status');
  if (!course) throw ApiError.notFound('Course not found.');
  const lessons = await Lesson.find({ course: courseId }).select('_id').lean();
  const quizzes = await Quiz.find({ lesson: { $in: lessons.map((lesson) => lesson._id) } }).select('_id').lean();
  const [enrollments, attempts] = await Promise.all([
    Enrollment.find({ course: courseId }).populate('member', 'firstName lastName email profilePicture role status').lean(),
    QuizAttempt.find({ quiz: { $in: quizzes.map((quiz) => quiz._id) }, submittedAt: { $ne: null } }).select('member correctCount totalQuestions score submittedAt').lean(),
  ]);
  const totals = new Map();
  for (const attempt of attempts) {
    const key = String(attempt.member);
    const row = totals.get(key) || { correct: 0, possible: 0, completedQuizzes: 0, lastSubmittedAt: null };
    row.correct += attempt.correctCount || 0;
    row.possible += attempt.totalQuestions || 0;
    row.completedQuizzes += 1;
    if (!row.lastSubmittedAt || attempt.submittedAt > row.lastSubmittedAt) row.lastSubmittedAt = attempt.submittedAt;
    totals.set(key, row);
  }
  const leaderboard = enrollments.filter((entry) => entry.member).map((entry) => {
    const member = entry.member;
    const score = totals.get(String(member._id)) || { correct: 0, possible: 0, completedQuizzes: 0, lastSubmittedAt: null };
    return {
      member: { id: String(member._id), firstName: member.firstName, lastName: member.lastName, email: member.email, profilePicture: member.profilePicture, status: member.status },
      scorePercent: score.possible ? Math.round(score.correct / score.possible * 100) : 0,
      correctAnswers: score.correct,
      possibleAnswers: score.possible,
      completedQuizzes: score.completedQuizzes,
      lastSubmittedAt: score.lastSubmittedAt,
      enrolledAt: entry.enrolledAt,
    };
  }).sort((a, b) => b.scorePercent - a.scorePercent || b.completedQuizzes - a.completedQuizzes || b.correctAnswers - a.correctAnswers || a.member.firstName.localeCompare(b.member.firstName) || a.member.lastName.localeCompare(b.member.lastName));
  return {
    department: 'GDG Web Development',
    course: { id: String(course._id), title: course.title, status: course.status },
    scoredCount: leaderboard.filter((entry) => entry.possibleAnswers > 0).length,
    leaderboard: leaderboard.map((entry, index) => ({ ...entry, rank: index + 1 })),
  };
}

module.exports = { courses, courseLeaderboard };
