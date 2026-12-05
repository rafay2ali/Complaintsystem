import '../config/env.js'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { connectDatabase } from '../config/database.js'
import User from '../models/User.js'
import Complaint from '../models/Complaint.js'
import { emailField, passwordField } from '../utils/validation.js'

const definitions = [
  ['ADMIN', 'admin', 'ResolveDesk Admin'],
  ['SUBADMIN', 'subadmin', 'Demo Sub Admin'],
  ['USER', 'user', 'Demo User'],
]

try {
  const accounts = definitions.map(([key, role, name]) => ({
    name, role,
    email: emailField(process.env['DEMO_' + key + '_EMAIL']),
    password: passwordField(process.env['DEMO_' + key + '_PASSWORD']),
  }))
  if (new Set(accounts.map(account => account.email)).size !== accounts.length) throw new Error('Use three distinct demo email addresses.')
  await connectDatabase()
  await Promise.all([User.createIndexes(), Complaint.createIndexes()])
  const existing = await User.find({ email: { $in: accounts.map(account => account.email) } })
  if (existing.some(user => !accounts.some(account => account.email === user.email && account.role === user.role))) {
    throw new Error('A demo email belongs to an account with a different role.')
  }
  const [, subadmin, user] = await Promise.all(accounts.map(async ({ password, ...account }) =>
    User.findOneAndUpdate({ email: account.email, role: account.role }, {
      $setOnInsert: { ...account, password: await bcrypt.hash(password, 12) },
    }, { upsert: true, returnDocument: 'after', runValidators: true })
  ))
  const samples = [
    ['DEMO-RD-001', 'Unable to access account settings', 'Technical', 'Pending', null, ''],
    ['DEMO-RD-002', 'Unexpected charge on my invoice', 'Billing', 'In Progress', subadmin._id, 'Reviewing the invoice with the billing team.'],
    ['DEMO-RD-003', 'Service request needed a follow-up', 'Service', 'Resolved', subadmin._id, 'The request was completed and the service was restored.'],
  ]
  for (const [trackingId, title, category, status, assignedTo, resolution] of samples) {
    await Complaint.updateOne({ trackingId }, {
      $setOnInsert: { trackingId, title, category, status, assignedTo, resolution, createdBy: user._id, description: title + '. Please review this complaint.' },
    }, { upsert: true, runValidators: true })
  }
  console.log('Demo accounts and complaints are ready.')
} catch (error) {
  const message = ['HttpError', 'Error'].includes(error.name) ? error.message : error.name
  console.error('Seed failed:', message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
