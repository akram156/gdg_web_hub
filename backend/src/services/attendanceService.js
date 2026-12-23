const crypto = require('crypto');
const Course = require('../models/Course');
const Enrollment = require('../models/CourseEnrollment');
const Week = require('../models/AttendanceWeek');
const Session = require('../models/AttendanceSession');
const Record = require('../models/AttendanceRecord');
const ApiError = require('../utils/ApiError');
const audit = require('./auditService');
const { isAdmin, assertCourseAccess, assignedCourseIds } = require('../utils/courseAccess');

const log = (actor, action, type, id, metadata = {}, ctx = {}) => audit.record({ actor: actor._id, action, entityType: type, entityId: id, metadata, ip: ctx.ip });

async function listCourses(user) {
  const filter = isAdmin(user) ? {} : { _id: { $in: assignedCourseIds(user) } };
  const enrollmentFilter = isAdmin(user) ? {} : { course: { $in: assignedCourseIds(user) } };
  const [courses, counts] = await Promise.all([Course.find(filter).sort({ title: 1 }).select('title status').lean(), Enrollment.aggregate([{ $match: enrollmentFilter }, { $group: { _id: '$course', count: { $sum: 1 } } }])]);
  const byCourse = new Map(counts.map((row) => [String(row._id), row.count]));
  return courses.map((course) => ({ id: String(course._id), title: course.title, status: course.status, enrolledCount: byCourse.get(String(course._id)) || 0 }));
}

async function listWeeks(courseId, user) {
  assertCourseAccess(user, courseId);
  const course = await Course.findById(courseId).select('title');
  if (!course) throw ApiError.notFound('Course not found.');
  const weeks = await Week.find({ course: courseId }).sort({ createdAt: -1 }).lean();
  return { course: { id: String(course._id), title: course.title }, weeks: await Promise.all(weeks.map(async (week) => {
    const [session, counts] = await Promise.all([Session.findOne({ week: week._id }).select('code status createdAt closedAt').lean(), Record.aggregate([{ $match: { week: week._id } }, { $group: { _id: '$status', count: { $sum: 1 } } }])]);
    const summary = Object.fromEntries(counts.map((row) => [row._id, row.count]));
    return { id: String(week._id), label: week.label, createdAt: week.createdAt, session, presentCount: summary.present || 0, absentCount: summary.absent || 0 };
  })) };
}

async function weeklyAnalytics(courseId, user) {
  assertCourseAccess(user, courseId);
  const course = await Course.findById(courseId).select('title');
  if (!course) throw ApiError.notFound('Course not found.');
  const [weeks, records] = await Promise.all([
    Week.find({ course: courseId }).sort({ createdAt: 1 }).select('label createdAt').lean(),
    Record.aggregate([{ $match: { course: course._id } }, { $group: { _id: { week: '$week', status: '$status' }, count: { $sum: 1 } } }]),
  ]);
  const counts = new Map();
  for (const row of records) {
    const id = String(row._id.week);
    const item = counts.get(id) || { present: 0, absent: 0, pending: 0 };
    item[row._id.status] = row.count;
    counts.set(id, item);
  }
  return {
    course: { id: String(course._id), title: course.title },
    weeks: weeks.map((week) => {
      const item = counts.get(String(week._id)) || { present: 0, absent: 0, pending: 0 };
      const total = item.present + item.absent + item.pending;
      return { id: String(week._id), label: week.label, date: week.createdAt, ...item, total, attendanceRate: total ? Math.round((item.present / total) * 100) : 0 };
    }),
  };
}

async function createWeek(courseId, label, actor, ctx) {
  assertCourseAccess(actor, courseId);
  if (!await Course.exists({ _id: courseId })) throw ApiError.notFound('Course not found.');
  try {
    const week = await Week.create({ course: courseId, label, createdBy: actor._id });
    await log(actor, 'attendance.week.create', 'AttendanceWeek', week._id, { course: courseId, label }, ctx);
    return week;
  } catch (error) {
    if (error.code === 11000) throw ApiError.conflict('That week already exists for this course.', 'ATTENDANCE_WEEK_EXISTS');
    throw error;
  }
}

async function roster(weekId, user) {
  const week = await Week.findById(weekId).populate('course', 'title');
  if (!week) throw ApiError.notFound('Attendance week not found.');
  assertCourseAccess(user, week.course._id);
  const [enrollments, records, session] = await Promise.all([Enrollment.find({ course: week.course._id }).populate('member', 'firstName lastName email profilePicture').lean(), Record.find({ week: weekId }).lean(), Session.findOne({ week: weekId }).select('code status createdAt closedAt').lean()]);
  const byMember = new Map(records.map((record) => [String(record.member), record]));
  return {
    week: { id: String(week._id), label: week.label, course: { id: String(week.course._id), title: week.course.title } }, session,
    members: enrollments.filter((row) => row.member).map((row) => {
      const member = row.member; const record = byMember.get(String(member._id));
      return { id: String(member._id), firstName: member.firstName, lastName: member.lastName, email: member.email, profilePicture: member.profilePicture, enrolledAt: row.enrolledAt, attendance: record ? { status: record.status, scannedAt: record.scannedAt } : null };
    }),
  };
}

async function startSession(weekId, actor, ctx) {
  const week = await Week.findById(weekId);
  if (!week) throw ApiError.notFound('Create a week before opening attendance.');
  assertCourseAccess(actor, week.course);
  if (await Session.exists({ week: weekId })) throw ApiError.conflict('Attendance has already been opened for this week.', 'ATTENDANCE_ALREADY_OPENED');
  const enrolled = await Enrollment.find({ course: week.course }).select('member').lean();
  if (!enrolled.length) throw ApiError.badRequest('Enroll members in the course before opening attendance.', 'NO_ENROLLED_MEMBERS');
  const session = await Session.create({ week: weekId, course: week.course, code: crypto.randomBytes(8).toString('hex').toUpperCase(), openedBy: actor._id });
  await Record.insertMany(enrolled.map(({ member }) => ({ week: weekId, course: week.course, member, status: 'pending' })), { ordered: false });
  await log(actor, 'attendance.session.open', 'AttendanceSession', session._id, { week: weekId, course: week.course }, ctx);
  return session;
}

async function scan(code, member, ctx) {
  const session = await Session.findOne({ code: code.toUpperCase(), status: 'active' });
  if (!session) throw ApiError.notFound('This attendance check-in is closed or invalid.');
  if (!await Enrollment.exists({ course: session.course, member: member._id })) throw ApiError.forbidden('Enroll in this course to check in.', 'COURSE_NOT_ENROLLED');
  const record = await Record.findOneAndUpdate({ week: session.week, member: member._id }, { $set: { status: 'present', scannedAt: new Date(), editedBy: null } }, { new: true });
  if (!record) throw ApiError.conflict('You were not on the attendance roster when it opened.', 'ATTENDANCE_ROSTER_MISSING');
  await log(member, 'attendance.checkin', 'AttendanceRecord', record._id, { week: session.week, course: session.course }, ctx);
  return { courseId: String(session.course), weekId: String(session.week), status: 'present', scannedAt: record.scannedAt };
}

async function closeSession(weekId, actor, ctx) {
  const week = await Week.findById(weekId).select('course');
  if (!week) throw ApiError.notFound('Attendance week not found.');
  assertCourseAccess(actor, week.course);
  const session = await Session.findOneAndUpdate({ week: weekId, status: 'active' }, { $set: { status: 'closed', closedAt: new Date() } }, { new: true });
  if (!session) throw ApiError.notFound('No open attendance session for this week.');
  await Record.updateMany({ week: weekId, status: 'pending' }, { $set: { status: 'absent' } });
  await log(actor, 'attendance.session.close', 'AttendanceSession', session._id, { week: weekId }, ctx);
  return session;
}

async function editRecord(weekId, memberId, status, actor, ctx) {
  const week = await Week.findById(weekId);
  if (!week) throw ApiError.notFound('Attendance week not found.');
  assertCourseAccess(actor, week.course);
  if (!await Enrollment.exists({ course: week.course, member: memberId })) throw ApiError.notFound('Member is not enrolled in this course.');
  const old = await Record.findOne({ week: weekId, member: memberId });
  const record = await Record.findOneAndUpdate({ week: weekId, member: memberId }, { $set: { course: week.course, status, editedBy: actor._id, ...(status === 'present' && !old?.scannedAt ? { scannedAt: new Date() } : {}) } }, { new: true, upsert: true, runValidators: true });
  await log(actor, 'attendance.record.edit', 'AttendanceRecord', record._id, { week: weekId, member: memberId, from: old?.status || null, to: status }, ctx);
  return record;
}

async function memberSummary(memberId) {
  const [absences, latest] = await Promise.all([Record.aggregate([{ $match: { member: memberId, status: 'absent' } }, { $group: { _id: '$course', count: { $sum: 1 } } }]), Record.find({ member: memberId }).sort({ updatedAt: -1 }).limit(5).populate('course', 'title').populate('week', 'label').lean()]);
  const courses = await Promise.all(absences.map(async (row) => ({ courseId: String(row._id), courseTitle: (await Course.findById(row._id).select('title').lean())?.title || 'Course', absences: row.count })));
  return { totalAbsences: absences.reduce((sum, row) => sum + row.count, 0), courses, recent: latest.map((row) => ({ courseTitle: row.course?.title, week: row.week?.label, status: row.status })) };
}

module.exports = { listCourses, listWeeks, weeklyAnalytics, createWeek, roster, startSession, scan, closeSession, editRecord, memberSummary };
