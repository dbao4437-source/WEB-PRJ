import { request } from './client.js';

const apiFilterNames = {
  q: 'keyword',
  search: 'keyword',
  level: 'grade',
  grade: 'grade',
  mode: 'format',
  teachingMode: 'format',
  location: 'area',
  dayOfWeek: 'day',
  timeSlot: 'shift',
};

export function getTutors(filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null || value === '') continue;
    params.set(apiFilterNames[key] || key, String(value));
  }
  return request(`/tutors${params.size ? `?${params}` : ''}`);
}

export function getTutor(id) {
  return request(`/tutors/${encodeURIComponent(id)}`);
}

export function getMyTutorProfile() {
  return request('/tutors/me');
}

export function updateMyTutorProfile(data) {
  return request('/tutors/me', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function updateAvailability(id, schedulePayload) {
  const body = Array.isArray(schedulePayload) ? { availability: schedulePayload } : schedulePayload;
  return request(`/tutors/${encodeURIComponent(id)}/availability`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export async function uploadTutorAvatar(file) {
  const form = new FormData();
  form.append('image', file);
  return request('/tutors/upload/avatar', {
    method: 'POST',
    body: form,
  });
}
