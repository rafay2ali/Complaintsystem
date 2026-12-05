import assert from 'node:assert/strict'
import { once } from 'node:events'
import { after, before, test } from 'node:test'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { createApp } from '../app.js'
import User from '../models/User.js'
import Complaint from '../models/Complaint.js'

const ids = Object.fromEntries(['user', 'subadmin', 'admin', 'inactive'].map(role => [role, new mongoose.Types.ObjectId()]))
const complaintId = String(new mongoose.Types.ObjectId())
let server
let url

before(async () => {
  process.env.JWT_SECRET = 'test-only-session-secret-for-resolvedesk'
  server = createApp().listen(0, '127.0.0.1')
  await once(server, 'listening')
  url = 'http://127.0.0.1:' + server.address().port
})

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve))
})

function cookie(role, expiresIn = '1h') {
  const token = jwt.sign({}, process.env.JWT_SECRET, { subject: String(ids[role]), issuer: 'resolvedesk', expiresIn })
  return 'resolvedesk_session=' + token
}

function request(path, options = {}) {
  return fetch(url + '/api' + path, options)
}

test('health succeeds and unauthenticated and expired sessions are rejected', async () => {
  assert.deepEqual(await (await request('/health')).json(), { status: 'ok' })
  assert.equal((await request('/auth/me')).status, 401)
  assert.equal((await request('/auth/me', { headers: { cookie: cookie('user', -1) } })).status, 401)
})

test('API returns a JSON 503 while the database is unavailable', async () => {
  const unavailable = createApp({ databaseReady: () => false }).listen(0, '127.0.0.1')
  await once(unavailable, 'listening')
  try {
    const base = 'http://127.0.0.1:' + unavailable.address().port
    for (const path of ['/api/health', '/api/auth/me']) {
      const response = await fetch(base + path)
      assert.equal(response.status, 503)
      assert.deepEqual(await response.json(), { message: 'The database is temporarily unavailable.' })
    }
  } finally {
    await new Promise(resolve => unavailable.close(resolve))
  }
})

test('unsafe requests require the CSRF header and reject unapproved origins', async () => {
  assert.equal((await request('/auth/logout', { method: 'POST' })).status, 403)
  const headers = { 'X-ResolveDesk-Request': '1', origin: 'https://unapproved.example' }
  assert.equal((await request('/auth/logout', { method: 'POST', headers })).status, 403)
})

test('registration fixes the role to user, hashes passwords and returns a protected cookie', async context => {
  const create = context.mock.method(User, 'create', async input => ({ ...input, _id: ids.user, isActive: true }))
  const response = await request('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-ResolveDesk-Request': '1' },
    body: JSON.stringify({ name: 'Test User', email: 'TEST@example.com', password: 'test-password-123', role: 'admin', isActive: false }),
  })
  assert.equal(response.status, 201)
  const account = await response.json()
  assert.equal(account.role, 'user')
  assert.equal(account.email, 'test@example.com')
  assert.equal(account.isActive, true)
  assert.equal(account.password, undefined)
  assert.match(create.mock.calls[0].arguments[0].password, /^\$2[aby]\$/)
  assert.match(response.headers.get('set-cookie'), /HttpOnly/)
  assert.match(response.headers.get('set-cookie'), /SameSite=Lax/)
})

test('roles and account activity are checked from persistence on each request', async context => {
  context.mock.method(User, 'findById', async id => ({
    _id: id, role: 'subadmin', isActive: id !== String(ids.inactive), password: 'never expose',
  }))
  assert.equal((await request('/admin/users', { headers: { cookie: cookie('subadmin') } })).status, 403)
  assert.equal((await request('/auth/me', { headers: { cookie: cookie('inactive') } })).status, 403)
  const response = await request('/auth/me', { headers: { cookie: cookie('user') } })
  assert.equal(response.status, 200)
  const account = await response.json()
  assert.equal(account.role, 'subadmin')
  assert.equal(account.password, undefined)
})

test('login checks the password and logout clears the cookie', async context => {
  const password = 'fixture-password-123'
  const user = { _id: ids.user, email: 'test@example.com', role: 'user', isActive: true, password: await bcrypt.hash(password, 4) }
  context.mock.method(User, 'findOne', () => ({ select: async () => user }))
  const headers = { 'Content-Type': 'application/json', 'X-ResolveDesk-Request': '1' }
  const login = value => request('/auth/login', { method: 'POST', headers, body: JSON.stringify({ email: user.email, password: value }) })
  assert.equal((await login('incorrect-password')).status, 401)
  const response = await login(password)
  assert.equal(response.status, 200)
  assert.equal((await response.json()).role, 'user')
  assert.match(response.headers.get('set-cookie'), /resolvedesk_session=/)
  const logout = await request('/auth/logout', { method: 'POST', headers })
  assert.equal(logout.status, 204)
  assert.match(logout.headers.get('set-cookie'), /resolvedesk_session=;/)
})

test('complaint details query by owner or assignee and conceal out-of-scope records', async context => {
  context.mock.method(User, 'findById', async id => {
    const role = Object.keys(ids).find(role => String(ids[role]) === id)
    return { _id: ids[role], role, isActive: true }
  })
  const query = { populate() { return this }, then(resolve) { resolve(null) } }
  const find = context.mock.method(Complaint, 'findOne', () => query)
  const path = '/complaints/' + complaintId
  for (const role of ['user', 'subadmin', 'admin']) {
    assert.equal((await request(path, { headers: { cookie: cookie(role) } })).status, 404)
  }
  assert.deepEqual(find.mock.calls.map(call => call.arguments[0]), [
    { _id: complaintId, createdBy: ids.user },
    { _id: complaintId, assignedTo: ids.subadmin },
    { _id: complaintId },
  ])
})

test('complaint updates require the right role, assignment and resolution remarks', async context => {
  context.mock.method(User, 'findById', async id => {
    const role = id === String(ids.user) ? 'user' : 'subadmin'
    return { _id: ids[role], role, isActive: true }
  })
  const query = { populate() { return this }, then(resolve) { resolve(null) } }
  const update = context.mock.method(Complaint, 'findOneAndUpdate', () => query)
  function patch(role, endpoint, body) {
    return request('/complaints/' + complaintId + '/' + endpoint, {
      method: 'PATCH',
      headers: { cookie: cookie(role), 'Content-Type': 'application/json', 'X-ResolveDesk-Request': '1' },
      body: JSON.stringify(body),
    })
  }
  assert.equal((await patch('user', 'status', { status: 'In Progress' })).status, 403)
  assert.equal((await patch('subadmin', 'assign', { assignedTo: String(ids.subadmin) })).status, 403)
  assert.equal((await patch('subadmin', 'status', { status: 'Resolved', resolution: '   ' })).status, 400)
  assert.equal((await patch('subadmin', 'status', { status: 'In Progress', assignedTo: 'ignored' })).status, 404)
  assert.equal(update.mock.calls.length, 1)
  assert.deepEqual(update.mock.calls[0].arguments.slice(0, 2), [
    { _id: complaintId, assignedTo: ids.subadmin },
    { status: 'In Progress' },
  ])
})
