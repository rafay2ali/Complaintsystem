import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import api from './routes/api.js'
import { handleError } from './middleware/errors.js'
import { HttpError } from './utils/validation.js'

const packagedFrontend = new URL('./dist/', import.meta.url)
const hasPackagedFrontend = existsSync(new URL('index.html', packagedFrontend))
const frontend = hasPackagedFrontend ? packagedFrontend : new URL('../Frontend/dist/', import.meta.url)
const dist = fileURLToPath(frontend)
const index = fileURLToPath(new URL('index.html', frontend))

export function createApp({ serveFrontend = process.env.NODE_ENV === 'production' || hasPackagedFrontend, databaseReady = () => true } = {}) {
  const app = express()
  const production = process.env.NODE_ENV === 'production'
  const allowedOrigins = new Set([process.env.APP_ORIGIN, ...(!production ? ['http://localhost:5173', 'http://127.0.0.1:5173'] : [])].filter(Boolean))
  if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY))
  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({
    origin: (origin, callback) => callback(null, Boolean(origin && allowedOrigins.has(origin))),
    credentials: true,
  }))
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (!databaseReady()) return res.status(503).json({ message: 'The database is temporarily unavailable.' })
    next()
  })
  app.use('/api', (req, _res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const origin = req.get('origin')
      if (req.get('X-ResolveDesk-Request') !== '1' || (origin && !allowedOrigins.has(origin))) {
        throw new HttpError(403, 'Request origin was not accepted.')
      }
    }
    next()
  })
  app.use(express.json({ limit: '32kb' }), cookieParser())
  app.use('/api', (req, _res, next) => {
    if (['POST', 'PATCH'].includes(req.method) && req.path !== '/auth/logout' &&
        (!req.body || typeof req.body !== 'object' || Array.isArray(req.body))) {
      throw new HttpError(400, 'Send a JSON object for this request.')
    }
    next()
  })
  app.use('/api', api)
  app.use('/api', (_req, res) => res.status(404).json({ message: 'API endpoint not found.' }))

  if (serveFrontend && existsSync(index)) {
    app.use(express.static(dist, { index: false }))
    app.get('/{*path}', (_req, res) => res.sendFile(index))
  }
  app.use((_req, res) => res.status(404).json({ message: 'Page not found.' }))
  app.use(handleError)
  return app
}
