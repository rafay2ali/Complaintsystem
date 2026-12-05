import './config/env.js'
import { createApp } from './app.js'
import { connectDatabase } from './config/database.js'
import User from './models/User.js'
import Complaint from './models/Complaint.js'

try {
  const missing = []
  if (!process.env.MONGO_URI?.trim()) missing.push('MONGO_URI (MongoDB connection string)')
  if ((process.env.JWT_SECRET?.trim().length ?? 0) < 32) missing.push('JWT_SECRET (at least 32 characters)')
  if (missing.length) throw new Error('Configure Backend/.env: ' + missing.join(', ') + '.')
  if (process.env.NODE_ENV === 'production' && !process.env.APP_ORIGIN?.startsWith('https://')) {
    throw new Error('Set APP_ORIGIN to the public HTTPS origin.')
  }
  if (process.env.TRUST_PROXY && !/^\d+$/.test(process.env.TRUST_PROXY)) throw new Error('TRUST_PROXY must be a number of trusted hops.')
  await connectDatabase()
  await Promise.all([User.createIndexes(), Complaint.createIndexes()])
  const port = Number(process.env.PORT || 5000)
  createApp().listen(port, () => console.log(`ResolveDesk API listening on port ${port}`))
} catch (error) {
  console.error(error.name === 'MongooseServerSelectionError' ? 'MongoDB connection failed. Check MONGO_URI and Atlas network access.' : 'ResolveDesk startup failed: ' + (error.name === 'Error' ? error.message : error.name))
  process.exit(1)
}
