import { request } from './api';

export const listWorkshops = () => request({ method: 'GET', url: '/workshops' }).then((r) => r.data.workshops);
export const listUpcomingWorkshops = () => request({ method: 'GET', url: '/workshops/upcoming' }).then((r) => r.data.workshops);
export const listWorkshopMentors = () => request({ method: 'GET', url: '/workshops/mentors' }).then((r) => r.data.mentors);
export const createWorkshop = (data) => request({ method: 'POST', url: '/workshops', data }).then((r) => r.data.workshop);
export const updateWorkshop = (id, data) => request({ method: 'PATCH', url: `/workshops/${id}`, data }).then((r) => r.data.workshop);
export const deleteWorkshop = (id) => request({ method: 'DELETE', url: `/workshops/${id}` });
