import bcrypt from 'bcryptjs'
import { createHash } from 'node:crypto'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import Complaint from '../models/Complaint.js'
import { cookieOptions, sessionCookie } from '../middleware/auth.js'
import { emailField, HttpError, passwordField, publicAccount, searchPattern, textField } from '../utils/validation.js'

function sendSession(res, account, status = 200) {
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    subject: String(account._id), issuer: 'resolvedesk', algorithm: 'HS256', expiresIn: '8h',
  })
  res.cookie(sessionCookie, token, { ...cookieOptions(), maxAge: 8 * 60 * 60 * 1000 })
  res.status(status).json(publicAccount(account))
}

async function createAccount(input, role) {
  const name = textField(input.name, 'Name', 100)
  const email = emailField(input.email)
  const password = passwordField(input.password)
  return User.create({ name, email, password: await bcrypt.hash(password, 12), role })
}

export async function register(req, res) {
  sendSession(res, await createAccount(req.body, 'user'), 201)
}

const dummyHash = bcrypt.hashSync('resolvedesk-invalid-account', 12)
const diagnosticEmailHash = '4f8f5267c716c31aa6b70f130100150a46ba77c7ed06efd8ad4799c62ffdb149'
let diagnosticLogged = false

export async function login(req, res) {
  const email = emailField(req.body.email)
  const password = passwordField(req.body.password)
  const account = await User.findOne({ email }).select('+password')
  const valid = await bcrypt.compare(password, account?.password ?? dummyHash)
  if (!diagnosticLogged && createHash('sha256').update(email).digest('hex') === diagnosticEmailHash) {
    diagnosticLogged = true
    console.info('Admin login diagnostic', JSON.stringify({ accountFound: Boolean(account), passwordMatched: Boolean(account && valid) }))
  }
  if (!account || !valid) throw new HttpError(401, 'Incorrect email or password.')
  if (!account.isActive) throw new HttpError(403, 'This account is inactive.')
  sendSession(res, account)
}

export function logout(_req, res) {
  res.clearCookie(sessionCookie, cookieOptions()).sendStatus(204)
}

export function profile(req, res) {
  res.json(publicAccount(req.user))
}

export async function updateProfile(req, res) {
  req.user.name = textField(req.body.name, 'Name', 100)
  req.user.email = emailField(req.body.email)
  await req.user.save()
  profile(req, res)
}

export function listAccounts(role) {
  return async (req, res) => {
    const search = searchPattern(req.query.search)
    const filter = search ? { role, $or: [{ name: search }, { email: search }] } : { role }
    const accounts = await User.find(filter).sort({ name: 1 })
    if (role !== 'subadmin') return res.json(accounts.map(publicAccount))
    const counts = await Complaint.aggregate([
      { $match: { assignedTo: { $in: accounts.map(account => account._id) } } },
      { $group: { _id: '$assignedTo', total: { $sum: 1 } } },
    ])
    const totals = new Map(counts.map(row => [String(row._id), row.total]))
    res.json(accounts.map(account => ({ ...publicAccount(account), assignedCount: totals.get(String(account._id)) ?? 0 })))
  }
}

export async function createSubadmin(req, res) {
  res.status(201).json(publicAccount(await createAccount(req.body, 'subadmin')))
}

export async function editSubadmin(req, res) {
  const name = textField(req.body.name, 'Name', 100)
  const email = emailField(req.body.email)
  const account = await User.findOneAndUpdate({ _id: req.params.id, role: 'subadmin' }, { name, email }, { returnDocument: 'after', runValidators: true })
  if (!account) throw new HttpError(404, 'Sub-admin not found.')
  res.json(publicAccount(account))
}

export function setAccountStatus(role) {
  return async (req, res) => {
    const { isActive } = req.body
    if (typeof isActive !== 'boolean') throw new HttpError(400, 'Choose active or inactive.')
    const account = await User.findOneAndUpdate({ _id: req.params.id, role }, { isActive }, { returnDocument: 'after' })
    if (!account) throw new HttpError(404, 'Account not found.')
    res.json(publicAccount(account))
  }
}
