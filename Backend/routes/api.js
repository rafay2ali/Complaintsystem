import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import * as accounts from '../controllers/accounts.js'
import * as complaints from '../controllers/complaints.js'
import { allow, authenticate } from '../middleware/auth.js'
import { scopeComplaint } from '../middleware/complaintAccess.js'

const api = Router()
const loginLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 15, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many attempts. Try again in 15 minutes.' } })

api.get('/health', (_req, res) => res.json({ status: 'ok' }))
api.post('/auth/register', loginLimiter, accounts.register)
api.post('/auth/login', loginLimiter, accounts.login)
api.post('/auth/logout', accounts.logout)
api.get('/auth/me', authenticate, accounts.profile)
api.get('/users/profile', authenticate, accounts.profile)
api.patch('/users/profile', authenticate, accounts.updateProfile)
api.get('/dashboard/stats', authenticate, complaints.stats)

const complaintRoutes = Router()
complaintRoutes.use(authenticate)
complaintRoutes.route('/').get(complaints.list).post(allow('user'), complaints.create)
complaintRoutes.get('/:id', scopeComplaint, complaints.detail)
complaintRoutes.patch('/:id/status', allow('admin', 'subadmin'), scopeComplaint, complaints.updateStatus)
complaintRoutes.patch('/:id/assign', allow('admin'), scopeComplaint, complaints.assign)
complaintRoutes.delete('/:id', allow('admin'), scopeComplaint, complaints.remove)
api.use('/complaints', complaintRoutes)

const admin = Router()
admin.use(authenticate, allow('admin'))
admin.get('/users', accounts.listAccounts('user'))
admin.patch('/users/:id/status', accounts.setAccountStatus('user'))
admin.route('/subadmins').get(accounts.listAccounts('subadmin')).post(accounts.createSubadmin)
admin.patch('/subadmins/:id', accounts.editSubadmin)
admin.patch('/subadmins/:id/status', accounts.setAccountStatus('subadmin'))
api.use('/admin', admin)

export default api
