import { request } from './api';

export const listCourses = () => request({ method: 'GET', url: '/courses' }).then((r) => r.data.courses);
export const getCourse = (id) => request({ method: 'GET', url: `/courses/${id}` }).then((r) => r.data);
export const createCourse = (data) => request({ method: 'POST', url: '/courses', data }).then((r) => r.data.course);
export const updateCourse = (id, data) => request({ method: 'PATCH', url: `/courses/${id}`, data }).then((r) => r.data.course);
export const createLesson = (id, data) => request({ method: 'POST', url: `/courses/${id}/lessons`, data }).then((r) => r.data.lesson);
export const deleteLesson = (courseId, lessonId) => request({ method: 'DELETE', url: `/courses/${courseId}/lessons/${lessonId}` });
export const addResource = (id, data) => request({ method: 'POST', url: `/courses/${id}/resources`, data }).then((r) => r.data.resource);
export const enrollCourse = (id) => request({ method: 'POST', url: `/courses/${id}/enroll` });
export const setLessonProgress = (courseId, lessonId, value) => request({ method: 'PATCH', url: `/courses/${courseId}/lessons/${lessonId}/progress`, data: { value } });
export const setLessonBookmark = (courseId, lessonId, value) => request({ method: 'PATCH', url: `/courses/${courseId}/lessons/${lessonId}/bookmark`, data: { value } });
export const listBookmarks = () => request({ method: 'GET', url: '/courses/bookmarks' }).then((r) => r.data.bookmarks);

export async function uploadToCloudinary(file, purpose) {
  const maxBytes = purpose === 'thumbnail' ? 5 * 1024 * 1024 : 10 * 1024 * 1024;
  const isPdf = file.type === 'application/pdf' || ((!file.type || file.type === 'application/octet-stream') && file.name.toLowerCase().endsWith('.pdf'));
  const allowed = purpose === 'thumbnail' ? ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) : isPdf;
  if (!allowed) throw new Error(purpose === 'thumbnail' ? 'Choose a JPG, PNG or WebP image.' : 'Choose a PDF file.');
  if (file.size > maxBytes) throw new Error(`File must be smaller than ${purpose === 'thumbnail' ? '5' : '10'} MB.`);
  const signed = await request({ method: 'POST', url: '/uploads/cloudinary/sign', data: { purpose } }).then((r) => r.data);
  const body = new FormData();
  body.append('file', file);
  body.append('api_key', signed.apiKey);
  body.append('timestamp', String(signed.timestamp));
  body.append('folder', signed.folder);
  body.append('public_id', signed.publicId);
  body.append('allowed_formats', signed.allowedFormats);
  body.append('signature', signed.signature);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/${signed.resourceType}/upload`, { method: 'POST', body });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error?.message || `Cloudinary upload failed (${response.status}).`);
  if (!result.secure_url) throw new Error('Cloudinary accepted the upload but did not return a secure file URL.');
  return result.secure_url;
}
