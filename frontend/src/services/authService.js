import { request } from './api';

export const authService = {
  register: (body) => request({ method: 'post', url: '/auth/register', data: body }).then((r) => r.data),
  login: (body) => request({ method: 'post', url: '/auth/login', data: body }).then((r) => r.data),
  logout: () => request({ method: 'post', url: '/auth/logout' }),
  me: () => request({ method: 'get', url: '/auth/me' }).then((r) => r.data.user),
  changePassword: (body) => request({ method: 'post', url: '/auth/change-password', data: body }).then((r) => r.data),
  forgotPassword: (body) => request({ method: 'post', url: '/auth/forgot-password', data: body }).then((r) => r.data),
  resetPassword: (body) => request({ method: 'post', url: '/auth/reset-password', data: body }).then((r) => r.data),
};
