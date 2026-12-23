import { request } from './api';

export const listEvents = () => request({ method: 'GET', url: '/events' }).then((r) => r.data.events);
export const listMemberEvents = () => request({ method: 'GET', url: '/events/member' }).then((r) => r.data.events);
export const createEvent = (data) => request({ method: 'POST', url: '/events', data }).then((r) => r.data.event);
export const updateEvent = (id, data) => request({ method: 'PATCH', url: `/events/${id}`, data }).then((r) => r.data.event);
export const deleteEvent = (id) => request({ method: 'DELETE', url: `/events/${id}` });
