import { request } from './client.js'

export function getMyAccount() {
  return request('/users/me')
}

export function updateMyAccount(data) {
  return request('/users/me', {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export function changeMyPassword(data) {
  return request('/users/me/password', {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function uploadMyAvatar(file) {
  const form = new FormData()
  form.append('image', file)
  return request('/users/me/avatar', {
    method: 'POST',
    body: form,
  })
}
