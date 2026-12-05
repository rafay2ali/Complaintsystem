import axios from 'axios'

export const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  withCredentials: true,
  headers: { 'X-ResolveDesk-Request': '1' },
})

export function isApiUnavailable(error) {
  return !error.response || [502, 503, 504].includes(error.response.status)
}

export function errorMessage(error) {
  if (isApiUnavailable(error)) {
    return 'The ResolveDesk API is unavailable. Try again once the backend is running.'
  }
  return error.response?.data?.message || 'Could not reach ResolveDesk. Please try again.'
}
