import { request } from './api';

export const memberService = {
  list: (params) => request({ method: 'get', url: '/members', params }).then((r) => ({ items: r.data, meta: r.meta })),
  stats: () => request({ method: 'get', url: '/members/stats' }).then((r) => r.data),
  get: (id) => request({ method: 'get', url: `/members/${id}` }).then((r) => r.data.user),
  create: (body) => request({ method: 'post', url: '/members', data: body }).then((r) => r.data.user),
  update: (id, body) => request({ method: 'patch', url: `/members/${id}`, data: body }).then((r) => r.data.user),
};
