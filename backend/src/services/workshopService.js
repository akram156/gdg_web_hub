const Workshop = require('../models/Workshop');
const Course = require('../models/Course');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const audit = require('./auditService');
const { isAdmin, assignedCourseIds } = require('../utils/courseAccess');

const populated = [
  { path: 'course', select: 'title status' },
  { path: 'mentor', select: 'firstName lastName email profilePicture role status' },
];
const log = (actor, action, workshop, metadata = {}, ctx = {}) => audit.record({ actor: actor._id, action, entityType: 'Workshop', entityId: workshop._id, metadata, ip: ctx.ip });

async function listAll(user) {
  const filter = isAdmin(user) ? {} : { course: { $in: assignedCourseIds(user) } };
  return Workshop.find(filter).populate(populated).sort({ scheduledAt: 1 });
}

async function listUpcoming() {
  const now = new Date();
  return Workshop.find({ scheduledAt: { $gte: now } }).populate({ path: 'course', match: { status: 'published' }, select: 'title status' }).populate({ path: 'mentor', select: 'firstName lastName profilePicture' }).sort({ scheduledAt: 1 }).then((items) => items.filter((item) => item.course));
}

async function mentors() {
  return User.find({ role: 'mentor', status: 'active' }).select('firstName lastName email profilePicture').sort({ firstName: 1, lastName: 1 }).lean();
}

async function create(data, actor, ctx) {
  if (!await Course.exists({ _id: data.course })) throw ApiError.notFound('Course not found.');
  if (!await User.exists({ _id: data.mentor, role: 'mentor', status: 'active' })) throw ApiError.badRequest('Choose an active mentor account.', 'WORKSHOP_MENTOR_INVALID');
  if (data.scheduledAt <= new Date()) throw ApiError.badRequest('Workshop time must be in the future.', 'WORKSHOP_TIME_PAST');
  try {
    const workshop = await Workshop.create({ ...data, createdBy: actor._id });
    await log(actor, 'workshop.create', workshop, { course: data.course, scheduledAt: data.scheduledAt, mentor: data.mentor, labNumber: data.labNumber }, ctx);
    return workshop.populate(populated);
  } catch (error) {
    if (error.code === 11000) throw ApiError.conflict('This course already has a workshop slot. Edit it to schedule the next workshop.', 'WORKSHOP_EXISTS');
    throw error;
  }
}

async function update(id, data, actor, ctx) {
  const workshop = await Workshop.findById(id);
  if (!workshop) throw ApiError.notFound('Workshop not found.');
  if (data.mentor && !await User.exists({ _id: data.mentor, role: 'mentor', status: 'active' })) throw ApiError.badRequest('Choose an active mentor account.', 'WORKSHOP_MENTOR_INVALID');
  if (data.scheduledAt && data.scheduledAt <= new Date()) throw ApiError.badRequest('Workshop time must be in the future.', 'WORKSHOP_TIME_PAST');
  const changes = {};
  for (const [key, value] of Object.entries(data)) {
    const previous = String(workshop[key]);
    const next = String(value);
    if (previous !== next) { changes[key] = { from: previous, to: next }; workshop[key] = value; }
  }
  if (Object.keys(changes).length) {
    await workshop.save();
    await log(actor, 'workshop.update', workshop, { changes }, ctx);
  }
  return workshop.populate(populated);
}

async function remove(id, actor, ctx) {
  const workshop = await Workshop.findByIdAndDelete(id);
  if (!workshop) throw ApiError.notFound('Workshop not found.');
  await log(actor, 'workshop.delete', workshop, { course: workshop.course, scheduledAt: workshop.scheduledAt, mentor: workshop.mentor, labNumber: workshop.labNumber }, ctx);
}

module.exports = { listAll, listUpcoming, mentors, create, update, remove };
