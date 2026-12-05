import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { test } from 'node:test'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { createApp } from '../app.js'
import User from '../models/User.js'
import Complaint from '../models/Complaint.js'

test('MongoDB workflow from registration through resolution and account deactivation', {
  skip: !process.env.TEST_MONGO_URI && 'Set TEST_MONGO_URI with permission to create and drop a temporary test database.',
  timeout: 45_000,
}, async () => {
  const dbName = 'resolvedesk_test_' + randomUUID().replaceAll('-', '')
  process.env.JWT_SECRET = 'integration-test-secret-only-resolvedesk'
  const password = 'workflow-test-only-123'
  let server
  try {
    await mongoose.connect(process.env.TEST_MONGO_URI, { dbName, serverSelectionTimeoutMS: 6000 })
    await Promise.all([User.createIndexes(), Complaint.createIndexes()])
    const admin = await User.create({ name: 'Admin', email: 'admin@example.test', role: 'admin', password: await bcrypt.hash(password, 12) })
    server = createApp().listen(0, '127.0.0.1')
    await once(server, 'listening')
    const base = 'http://127.0.0.1:' + server.address().port + '/api'

    async function call(path, status, { method = 'GET', cookie, body } = {}) {
      const headers = { 'X-ResolveDesk-Request': '1' }
      if (cookie) headers.cookie = cookie
      if (body) headers['Content-Type'] = 'application/json'
      const response = await fetch(base + path, { method, headers, body: body && JSON.stringify(body) })
      const data = response.status === 204 ? null : await response.json()
      assert.equal(response.status, status, path + ' ' + JSON.stringify(data))
      return { data, cookie: response.headers.get('set-cookie')?.split(';')[0] }
    }

    const login = (email, status = 200) => call('/auth/login', status, { method: 'POST', body: { email, password } })
    const register = email => call('/auth/register', 201, { method: 'POST', body: { email, password, name: email, role: 'admin' } })
    const owner = await register('owner@example.test')
    const stranger = await register('stranger@example.test')
    const supervisor = await login(admin.email)
    assert.equal(owner.data.role, 'user')
    assert.equal((await login(owner.data.email)).data.role, 'user')
    assert.equal(supervisor.data.role, 'admin')
    const createSubadmin = email => call('/admin/subadmins', 201, { method: 'POST', cookie: supervisor.cookie, body: { email, password, name: email } })
    const handlerAccount = await createSubadmin('handler@example.test')
    await createSubadmin('other@example.test')
    const handler = await login(handlerAccount.data.email)
    const other = await login('other@example.test')
    assert.equal(handler.data.role, 'subadmin')
    const { data: profile } = await call('/users/profile', 200, {
      method: 'PATCH', cookie: owner.cookie, body: { name: 'Updated owner', email: owner.data.email, role: 'admin', isActive: false },
    })
    assert.equal(profile.name, 'Updated owner')
    assert.equal(profile.role, 'user')
    assert.equal(profile.isActive, true)
    const { data: complaint } = await call('/complaints', 201, { method: 'POST', cookie: owner.cookie, body: { title: 'Invoice issue', description: 'Please review the charge.', category: 'Billing' } })
    assert.equal(complaint.status, 'Pending')
    const detail = '/complaints/' + complaint._id
    await call(detail, 404, { cookie: stranger.cookie })
    await call(detail, 404, { cookie: handler.cookie })
    await call('/admin/users', 403, { cookie: handler.cookie })
    await call(detail + '/assign', 200, { method: 'PATCH', cookie: supervisor.cookie, body: { assignedTo: handler.data._id } })
    await call(detail, 404, { cookie: other.cookie })
    assert.equal((await call('/dashboard/stats', 200, { cookie: other.cookie })).data.total, 0)
    assert.equal((await call('/dashboard/stats', 200, { cookie: handler.cookie })).data.total, 1)
    await call(detail + '/status', 200, { method: 'PATCH', cookie: handler.cookie, body: { status: 'In Progress' } })
    await call(detail + '/status', 400, { method: 'PATCH', cookie: handler.cookie, body: { status: 'Resolved' } })
    await call(detail + '/status', 200, { method: 'PATCH', cookie: handler.cookie, body: { status: 'Resolved', resolution: 'Charge corrected.' } })
    const resolved = await call(detail, 200, { cookie: owner.cookie })
    assert.equal(resolved.data.status, 'Resolved')
    assert.equal(resolved.data.resolution, 'Charge corrected.')
    assert.equal((await call('/complaints?status=Resolved&category=Billing', 200, { cookie: owner.cookie })).data.length, 1)
    await call('/admin/subadmins/' + handler.data._id + '/status', 200, { method: 'PATCH', cookie: supervisor.cookie, body: { isActive: false } })
    await call(detail, 403, { cookie: handler.cookie })
    await call(detail + '/assign', 400, { method: 'PATCH', cookie: supervisor.cookie, body: { assignedTo: handler.data._id } })
    await call('/admin/users/' + admin._id + '/status', 404, { method: 'PATCH', cookie: supervisor.cookie, body: { isActive: false } })
    await call('/admin/users/' + owner.data._id + '/status', 200, { method: 'PATCH', cookie: supervisor.cookie, body: { isActive: false } })
    await login(owner.data.email, 403)
    await call(detail, 403, { cookie: owner.cookie })
  } finally {
    try {
      if (server) await new Promise(resolve => server.close(resolve))
      if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase()
    } finally {
      await mongoose.disconnect()
    }
  }
})
