import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import { HttpError } from '../utils/validation.js'

export const sessionCookie = 'resolvedesk_session'

export function cookieOptions() {
  return { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' }
}

export async function authenticate(req, _res, next) {
  let payload
  try {
    payload = jwt.verify(req.cookies[sessionCookie], process.env.JWT_SECRET, { algorithms: ['HS256'], issuer: 'resolvedesk' })
  } catch {
    throw new HttpError(401, 'Please sign in.')
  }
  const user = await User.findById(payload.sub)
  if (!user) throw new HttpError(401, 'Please sign in.')
  if (!user.isActive) throw new HttpError(403, 'This account is inactive.')
  req.user = user
  next()
}

export function allow(...roles) {
  return (req, _res, next) => {
    if (!roles.includes(req.user.role)) throw new HttpError(403, 'You do not have access to this action.')
    next()
  }
}
