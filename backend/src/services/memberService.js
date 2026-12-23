const User = require('../models/User');
const Course = require('../models/Course');
const ApiError = require('../utils/ApiError');
const { hashPassword } = require('../utils/password');
const { pageMeta } = require('../utils/response');
const audit = require('./auditService');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function validateMentorCourses(role, courseIds = []) {
  if (role !== 'mentor') return [];
  const unique = [...new Set(courseIds.map(String))];
  if (!unique.length) throw ApiError.badRequest('Assign at least one course to this mentor.', 'MENTOR_COURSE_REQUIRED');
  if (await Course.countDocuments({ _id: { $in: unique } }) !== unique.length) throw ApiError.badRequest('One or more assigned courses do not exist.', 'MENTOR_COURSE_INVALID');
  return unique;
}

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name: { lastName: 1, firstName: 1 },
};

async function list({ page, limit, search, role, status, level, sort }) {
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (level) filter.learningLevel = level;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ firstName: rx }, { lastName: rx }, { email: rx }];
  }
  const [items, total] = await Promise.all([
    User.find(filter).sort(SORTS[sort]).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  return { items, meta: pageMeta(page, limit, total) };
}

async function getById(id) {
  const user = await User.findById(id);
  if (!user) throw ApiError.notFound('Member not found.');
  return user;
}

async function create(data, actor, ctx = {}) {
  const { password, ...rest } = data;
  rest.mentorCourses = await validateMentorCourses(rest.role, rest.mentorCourses || []);
  let user;
  try {
    user = await User.create({ ...rest, passwordHash: await hashPassword(password) });
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('An account with this email already exists.', 'EMAIL_TAKEN');
    throw err;
  }
  await audit.record({
    actor: actor._id,
    action: 'member.create',
    entityType: 'User',
    entityId: user._id,
    metadata: { role: user.role, status: user.status, mentorCourses: user.mentorCourses.map(String) },
    ip: ctx.ip,
  });
  return user;
}

async function assertAnotherActiveAdmin(excludeId) {
  const others = await User.countDocuments({ role: 'admin', status: 'active', _id: { $ne: excludeId } });
  if (others === 0) {
    throw ApiError.conflict('At least one active administrator must remain.', 'LAST_ADMIN');
  }
}

async function update(id, patch, actor, ctx = {}) {
  const user = await User.findById(id).select('+tokenVersion');
  if (!user) throw ApiError.notFound('Member not found.');

  const isSelf = String(user._id) === String(actor._id);
  const losesAdmin = user.role === 'admin' && ((patch.role && patch.role !== 'admin') || (patch.status && patch.status !== 'active'));

  if (isSelf && patch.role && patch.role !== user.role) {
    throw ApiError.forbidden('You cannot change your own role.', 'SELF_ROLE_CHANGE');
  }
  if (isSelf && patch.status && patch.status !== 'active') {
    throw ApiError.forbidden('You cannot deactivate your own account.', 'SELF_DEACTIVATION');
  }
  if (losesAdmin) await assertAnotherActiveAdmin(user._id);

  const finalRole = patch.role || user.role;
  const assignedCourses = Object.prototype.hasOwnProperty.call(patch, 'mentorCourses') ? patch.mentorCourses : user.mentorCourses;
  const normalizedCourses = await validateMentorCourses(finalRole, assignedCourses || []);
  const effectivePatch = { ...patch };
  if (finalRole === 'mentor' || Object.prototype.hasOwnProperty.call(patch, 'mentorCourses') || finalRole !== user.role) effectivePatch.mentorCourses = normalizedCourses;

  const changes = {};
  for (const [key, value] of Object.entries(effectivePatch)) {
    if (key === 'mentorPermissions') {
      for (const [perm, flag] of Object.entries(value)) {
        if (user.mentorPermissions[perm] !== flag) {
          changes[`mentorPermissions.${perm}`] = { from: user.mentorPermissions[perm], to: flag };
          user.mentorPermissions[perm] = flag;
        }
      }
    } else if (key === 'mentorCourses') {
      const previous = (user.mentorCourses || []).map(String);
      const next = value.map(String);
      if (previous.length !== next.length || previous.some((courseId, index) => courseId !== next[index])) {
        changes.mentorCourses = { from: previous, to: next };
        user.mentorCourses = value;
      }
    } else if (user[key] !== value) {
      changes[key] = { from: user[key], to: value };
      user[key] = value;
    }
  }
  if (Object.keys(changes).length === 0) return user;

  // Leaving "active" revokes any tokens already issued.
  if (changes.status && patch.status !== 'active') user.tokenVersion += 1;

  try {
    await user.save();
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('An account with this email already exists.', 'EMAIL_TAKEN');
    throw err;
  }
  await audit.record({
    actor: actor._id,
    action: 'member.update',
    entityType: 'User',
    entityId: user._id,
    metadata: { changes },
    ip: ctx.ip,
  });
  return user;
}

async function stats() {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const group = (field) => User.aggregate([{ $group: { _id: `$${field}`, count: { $sum: 1 } } }]);
  const toMap = (rows, keys) =>
    keys.reduce((acc, k) => ({ ...acc, [k]: rows.find((r) => r._id === k)?.count || 0 }), {});

  const [byStatus, byRole, byLevel, total, joinedLast30Days] = await Promise.all([
    group('status'),
    group('role'),
    group('learningLevel'),
    User.countDocuments(),
    User.countDocuments({ createdAt: { $gte: since } }),
  ]);
  return {
    total,
    joinedLast30Days,
    byStatus: toMap(byStatus, User.STATUSES),
    byRole: toMap(byRole, User.ROLES),
    byLevel: toMap(byLevel, User.LEVELS),
  };
}

module.exports = { list, getById, create, update, stats };
