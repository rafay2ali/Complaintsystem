import './config/env.js'
import { setTimeout as delay } from 'node:timers/promises'
import mongoose from 'mongoose'
import { createApp } from './app.js'
import { connectDatabase } from './config/database.js'
import User from './models/User.js'
import Complaint from './models/Complaint.js'

async function start() {
  const missing = []
  if (!process.env.MONGO_URI?.trim()) missing.push('MONGO_URI (MongoDB connection string)')
  if ((process.env.JWT_SECRET?.trim().length ?? 0) < 32) missing.push('JWT_SECRET (at least 32 characters)')
  if (missing.length) throw new Error('Configure Backend/.env: ' + missing.join(', ') + '.')
  if (process.env.NODE_ENV === 'production' && !process.env.APP_ORIGIN?.startsWith('https://')) {
    throw new Error('Set APP_ORIGIN to the public HTTPS origin.')
  }
  if (process.env.TRUST_PROXY && !/^\d+$/.test(process.env.TRUST_PROXY)) throw new Error('TRUST_PROXY must be a number of trusted hops.')
  const port = Number(process.env.PORT || 5000)
  let indexesReady = false
  const app = createApp({ databaseReady: () => indexesReady && mongoose.connection.readyState === 1 })
  app.listen(port, () => console.log(`ResolveDesk listening on port ${port}`))

  while (!indexesReady) {
    try {
      if (mongoose.connection.readyState !== 1) await connectDatabase()
      await Promise.all([User.createIndexes(), Complaint.createIndexes()])
      indexesReady = true
      console.log('MongoDB is ready.')
    } catch (error) {
      const code = error.code ?? error.cause?.code
      console.error(`MongoDB startup check failed (${error.name}${code ? ': ' + code : ''}). Retrying in 10 seconds.`)
      await delay(10_000)
    }
  }
}

start().catch(error => {
  console.error(error.name === 'MongooseServerSelectionError' ? 'MongoDB connection failed. Check MONGO_URI and Atlas network access.' : 'ResolveDesk startup failed: ' + (error.name === 'Error' ? error.message : error.name))
  process.exit(1)
})
