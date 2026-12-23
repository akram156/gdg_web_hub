const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');
const audit = require('./auditService');

const writeLog = (actor, action, event, metadata, ctx = {}) => audit.record({ actor: actor._id, action, entityType: 'Event', entityId: event._id, metadata, ip: ctx.ip });

async function listAll() {
  return Event.find().sort({ startsAt: 1 });
}

async function listMemberEvents() {
  return Event.find().sort({ startsAt: 1 }).select('title description startsAt endsAt location');
}

async function create(data, actor, ctx) {
  if (data.endsAt && (!data.startsAt || data.endsAt <= data.startsAt)) throw ApiError.badRequest('Set a start date before adding an end time, and make sure the end is later.', 'EVENT_TIME_INVALID');
  const event = await Event.create({ ...data, createdBy: actor._id });
  await writeLog(actor, 'event.create', event, { title: event.title, startsAt: event.startsAt, location: event.location }, ctx);
  return event;
}

async function update(id, data, actor, ctx) {
  const event = await Event.findById(id);
  if (!event) throw ApiError.notFound('Event not found.');
  const startsAt = Object.hasOwn(data, 'startsAt') ? data.startsAt : event.startsAt;
  const endsAt = Object.hasOwn(data, 'endsAt') ? data.endsAt : event.endsAt;
  if (endsAt && (!startsAt || endsAt <= startsAt)) throw ApiError.badRequest('Set a start date before adding an end time, and make sure the end is later.', 'EVENT_TIME_INVALID');
  const changes = {};
  for (const [key, value] of Object.entries(data)) {
    const previous = String(event[key] ?? '');
    const next = String(value ?? '');
    if (previous !== next) { changes[key] = { from: previous, to: next }; event[key] = value; }
  }
  if (Object.keys(changes).length) {
    await event.save();
    await writeLog(actor, 'event.update', event, { changes }, ctx);
  }
  return event;
}

async function remove(id, actor, ctx) {
  const event = await Event.findByIdAndDelete(id);
  if (!event) throw ApiError.notFound('Event not found.');
  await writeLog(actor, 'event.delete', event, { title: event.title, startsAt: event.startsAt, location: event.location }, ctx);
}

module.exports = { listAll, listMemberEvents, create, update, remove };
