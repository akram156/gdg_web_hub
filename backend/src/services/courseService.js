const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Resource = require('../models/Resource');
const Enrollment = require('../models/CourseEnrollment');
const Progress = require('../models/LessonProgress');
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const QuizSession = require('../models/QuizSession');
const QuizAttempt = require('../models/QuizAttempt');
const ApiError = require('../utils/ApiError');
const audit = require('./auditService');
const { isAdmin, assertCourseAccess, assignedCourseIds } = require('../utils/courseAccess');

const editable = (role) => ['admin', 'mentor'].includes(role);
const findCourse = async (id, user) => {
  const course = await Course.findById(id);
  if (!course) throw ApiError.notFound('Course not found.');
  if (user.role === 'mentor') assertCourseAccess(user, course._id);
  else if (course.status !== 'published' && !editable(user.role)) throw ApiError.notFound('Course not found.');
  return course;
};

async function list(user) {
  const filter = isAdmin(user) ? {} : user.role === 'mentor' ? { _id: { $in: assignedCourseIds(user) } } : { status: 'published' };
  const courses = await Course.find(filter).sort({ createdAt: -1 }).lean();
  const [enrollments, rows] = await Promise.all([
    Enrollment.find({ member: user._id }).select('course').lean(),
    Progress.aggregate([{ $match: { member: user._id, completedAt: { $ne: null } } }, { $group: { _id: '$course', count: { $sum: 1 } } }]),
  ]);
  const enrolled = new Set(enrollments.map((e) => String(e.course)));
  const completed = new Map(rows.map((row) => [String(row._id), row.count]));
  const all = await Promise.all(courses.map(async (course) => ({
    ...course,
    id: String(course._id),
    enrolled: enrolled.has(String(course._id)),
    completedLessons: completed.get(String(course._id)) || 0,
    lessonCount: await Lesson.countDocuments({ course: course._id }),
  })));
  return all;
}

async function detail(id, user) {
  const course = await findCourse(id, user);
  const [lessons, resources, enrollment, progress] = await Promise.all([
    Lesson.find({ course: id }).sort({ position: 1 }),
    Resource.find({ course: id }).sort({ createdAt: 1 }),
    Enrollment.exists({ course: id, member: user._id }),
    Progress.find({ course: id, member: user._id }).lean(),
  ]);
  const byLesson = new Map(progress.map((p) => [String(p.lesson), p]));
  const quizzes = await Quiz.find({ lesson: { $in: lessons.map((lesson) => lesson._id) }, status: 'published' }).select('lesson title durationSeconds');
  const quizByLesson = new Map(quizzes.map((quiz) => [String(quiz.lesson), quiz]));
  const resourcesForLesson = new Map();
  for (const resource of resources) {
    if (!resource.lesson) continue;
    const key = String(resource.lesson);
    resourcesForLesson.set(key, [...(resourcesForLesson.get(key) || []), resource]);
  }
  return {
    course, enrolled: Boolean(enrollment),
    lessons: lessons.map((lesson) => ({ ...lesson.toJSON(), completed: Boolean(byLesson.get(String(lesson._id))?.completedAt), bookmarked: Boolean(byLesson.get(String(lesson._id))?.bookmarkedAt), resources: resourcesForLesson.get(String(lesson._id)) || [], quiz: quizByLesson.get(String(lesson._id)) || null })),
    resources: resources.filter((resource) => !resource.lesson),
  };
}

const record = (actor, action, entityType, entityId, metadata, ctx = {}) => audit.record({ actor: actor._id, action, entityType, entityId, metadata, ip: ctx.ip });

async function createCourse(data, actor, ctx) {
  const course = await Course.create({ ...data, createdBy: actor._id });
  await record(actor, 'course.create', 'Course', course._id, { title: course.title, status: course.status }, ctx);
  return course;
}
async function updateCourse(id, data, actor, ctx) {
  const before = await findCourse(id, actor);
  if (actor.role === 'mentor' && (data.status || data.slug)) throw ApiError.forbidden('Mentors cannot change a course status or URL slug.', 'COURSE_FIELD_RESTRICTED');
  const course = await Course.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  const changes = Object.fromEntries(Object.keys(data).filter((key) => before[key] !== data[key]).map((key) => [key, { from: before[key], to: data[key] }]));
  if (Object.keys(changes).length) await record(actor, 'course.update', 'Course', course._id, { changes }, ctx);
  return course;
}
async function createLesson(courseId, data, user, ctx) {
  await findCourse(courseId, user);
  const lesson = await Lesson.create({ ...data, course: courseId });
  await record(user, 'lesson.create', 'Lesson', lesson._id, { course: courseId, title: lesson.title }, ctx);
  return lesson;
}
async function updateLesson(courseId, lessonId, data, user, ctx) {
  await findCourse(courseId, user);
  const before = await Lesson.findOne({ _id: lessonId, course: courseId });
  if (!before) throw ApiError.notFound('Lesson not found.');
  const lesson = await Lesson.findOneAndUpdate({ _id: lessonId, course: courseId }, data, { new: true, runValidators: true });
  const changes = Object.fromEntries(Object.keys(data).filter((key) => before[key] !== data[key]).map((key) => [key, { from: before[key], to: data[key] }]));
  if (Object.keys(changes).length) await record(user, 'lesson.update', 'Lesson', lesson._id, { course: courseId, changes }, ctx);
  return lesson;
}
async function removeLesson(courseId, lessonId, user, ctx) {
  await findCourse(courseId, user);
  const lesson = await Lesson.findOneAndDelete({ _id: lessonId, course: courseId });
  if (!lesson) throw ApiError.notFound('Lesson not found.');
  const quizIds = await Quiz.distinct('_id', { lesson: lessonId });
  await Promise.all([
    Progress.deleteMany({ lesson: lessonId }),
    Resource.deleteMany({ lesson: lessonId }),
    Question.deleteMany({ quiz: { $in: quizIds } }),
    QuizAttempt.deleteMany({ quiz: { $in: quizIds } }),
    QuizSession.deleteMany({ quiz: { $in: quizIds } }),
    Quiz.deleteMany({ lesson: lessonId }),
  ]);
  const remaining = await Lesson.find({ course: courseId }).sort({ position: 1 });
  for (const [position, item] of remaining.entries()) {
    if (item.position !== position) await Lesson.updateOne({ _id: item._id }, { $set: { position } });
  }
  await record(user, 'lesson.delete', 'Lesson', lesson._id, { course: courseId, title: lesson.title }, ctx);
}
async function addResource(courseId, data, user, ctx) {
  await findCourse(courseId, user);
  if (data.lesson && !await Lesson.exists({ _id: data.lesson, course: courseId })) throw ApiError.badRequest('Lesson must belong to this course.');
  const resource = await Resource.create({ ...data, course: courseId });
  await record(user, 'resource.create', 'Resource', resource._id, { course: courseId, title: resource.title, format: resource.format }, ctx);
  return resource;
}
async function enroll(courseId, user) {
  await findCourse(courseId, user);
  await Enrollment.updateOne({ course: courseId, member: user._id }, { $setOnInsert: { course: courseId, member: user._id } }, { upsert: true });
  return { enrolled: true };
}
async function setProgress(courseId, lessonId, member, field, value) {
  await findCourse(courseId, member);
  if (!editable(member.role) && !await Enrollment.exists({ course: courseId, member: member._id })) {
    throw ApiError.forbidden('Enroll in this course before saving lesson progress.', 'COURSE_NOT_ENROLLED');
  }
  if (!await Lesson.exists({ _id: lessonId, course: courseId })) throw ApiError.notFound('Lesson not found.');
  const update = { $set: { [field]: value ? new Date() : null }, $setOnInsert: { course: courseId, lesson: lessonId, member: member._id } };
  const row = await Progress.findOneAndUpdate({ lesson: lessonId, member: member._id }, update, { upsert: true, new: true, runValidators: true });
  return { completed: Boolean(row.completedAt), bookmarked: Boolean(row.bookmarkedAt) };
}
async function bookmarks(member) {
  const filter = { member: member._id, bookmarkedAt: { $ne: null } };
  if (member.role === 'mentor') filter.course = { $in: assignedCourseIds(member) };
  const rows = await Progress.find(filter).populate('lesson').populate('course');
  return rows.filter((row) => row.lesson && row.course).map((row) => ({ lesson: row.lesson, course: row.course }));
}
module.exports = { editable, list, detail, createCourse, updateCourse, createLesson, updateLesson, removeLesson, addResource, enroll, setProgress, bookmarks };
