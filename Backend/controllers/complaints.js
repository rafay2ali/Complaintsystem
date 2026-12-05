import { randomUUID } from 'node:crypto'
import Complaint, { categories, statuses } from '../models/Complaint.js'
import User from '../models/User.js'
import { scopeFor } from '../middleware/complaintAccess.js'
import { HttpError, searchPattern, textField } from '../utils/validation.js'

function withPeople(query) {
  return query.populate('createdBy', 'name email').populate('assignedTo', 'name')
}

function requireComplaint(complaint) {
  if (!complaint) throw new HttpError(404, 'Complaint not found.')
  return complaint
}

export async function create(req, res) {
  const { category } = req.body
  if (!categories.includes(category)) throw new HttpError(400, 'Choose a valid category.')
  const complaint = await Complaint.create({
    trackingId: 'RD-' + randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase(),
    title: textField(req.body.title, 'Title', 150),
    description: textField(req.body.description, 'Description', 4000),
    category,
    createdBy: req.user._id,
  })
  res.status(201).json(complaint)
}

export async function list(req, res) {
  const filter = scopeFor(req.user)
  const { status, category } = req.query
  if (status) {
    if (!statuses.includes(status)) throw new HttpError(400, 'Choose a valid status.')
    filter.status = status
  }
  if (category) {
    if (!categories.includes(category)) throw new HttpError(400, 'Choose a valid category.')
    filter.category = category
  }
  const search = searchPattern(req.query.search)
  if (search) filter.$or = [{ title: search }, { trackingId: search }]
  res.json(await withPeople(Complaint.find(filter).sort({ createdAt: -1 })))
}

export async function detail(req, res) {
  res.json(requireComplaint(await withPeople(Complaint.findOne(req.complaintFilter))))
}

export async function updateStatus(req, res) {
  const { status } = req.body
  if (!statuses.includes(status)) throw new HttpError(400, 'Choose a valid status.')
  const update = { status }
  if (req.body.resolution !== undefined || status === 'Resolved') {
    update.resolution = textField(req.body.resolution, 'Resolution remarks', 4000, status === 'Resolved')
  }
  const query = Complaint.findOneAndUpdate(req.complaintFilter, update, { returnDocument: 'after', runValidators: true })
  res.json(requireComplaint(await withPeople(query)))
}

export async function assign(req, res) {
  const { assignedTo } = req.body
  if (typeof assignedTo !== 'string' || !/^[a-f0-9]{24}$/i.test(assignedTo)) {
    throw new HttpError(400, 'Choose an active sub-admin.')
  }
  const assignee = await User.exists({ _id: assignedTo, role: 'subadmin', isActive: true })
  if (!assignee) throw new HttpError(400, 'Choose an active sub-admin.')
  const query = Complaint.findOneAndUpdate(req.complaintFilter, { assignedTo }, { returnDocument: 'after', runValidators: true })
  res.json(requireComplaint(await withPeople(query)))
}

export async function remove(req, res) {
  requireComplaint(await Complaint.findOneAndDelete(req.complaintFilter))
  res.sendStatus(204)
}

export async function stats(req, res) {
  const scope = scopeFor(req.user)
  const [counts, recent] = await Promise.all([
    Complaint.aggregate([{ $match: scope }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    withPeople(Complaint.find(scope).sort({ createdAt: -1 }).limit(5)),
  ])
  const byStatus = Object.fromEntries(statuses.map(status => [status, 0]))
  for (const row of counts) byStatus[row._id] = row.count
  const summary = { total: counts.reduce((total, row) => total + row.count, 0), byStatus, recent }
  if (req.user.role === 'admin') {
    [summary.users, summary.subadmins] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'subadmin' }),
    ])
  }
  res.json(summary)
}
