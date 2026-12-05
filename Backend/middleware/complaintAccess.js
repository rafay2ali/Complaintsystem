import mongoose from 'mongoose'
import { HttpError } from '../utils/validation.js'

export function scopeFor(user) {
  if (user.role === 'user') return { createdBy: user._id }
  if (user.role === 'subadmin') return { assignedTo: user._id }
  if (user.role === 'admin') return {}
  throw new HttpError(403, 'You do not have access to complaints.')
}

export function scopeComplaint(req, _res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) throw new HttpError(404, 'Complaint not found.')
  req.complaintFilter = { _id: req.params.id, ...scopeFor(req.user) }
  next()
}
