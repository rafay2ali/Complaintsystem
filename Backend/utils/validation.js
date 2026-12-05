export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function textField(value, label, max, required = true) {
  if (typeof value !== 'string' || value.trim().length > max || (required && !value.trim())) {
    throw new HttpError(400, `${label} must contain ${required ? '1 to ' : 'at most '}${max} characters.`)
  }
  return value.trim()
}

export function emailField(value) {
  const email = textField(value, 'Email', 254).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.')
  return email
}

export function passwordField(value) {
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value) > 72) {
    throw new HttpError(400, 'Use at least 8 characters and at most 72 bytes for the password.')
  }
  return value
}

export function searchPattern(value) {
  if (value === undefined || value === '') return null
  const term = textField(value, 'Search', 100, false)
  return new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
}

export function publicAccount(user) {
  const { _id, name, email, role, isActive, createdAt } = user
  return { _id, name, email, role, isActive, createdAt }
}
