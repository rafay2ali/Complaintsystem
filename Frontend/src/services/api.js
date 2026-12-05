import axios from 'axios'

export const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  withCredentials: true,
  headers: { 'X-ResolveDesk-Request': '1' },
})

export function errorMessage(error) {
  if (!error.response || [502, 503, 504].includes(error.response.status)) {
    return 'The ResolveDesk API is unavailable. Try again once the backend is running.'
  }
  return error.response?.data?.message || 'Could not reach ResolveDesk. Please try again.'
}
