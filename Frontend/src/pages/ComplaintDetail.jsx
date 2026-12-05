import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Badge, Dialog, ErrorText, Field, Heading, Loading, Select } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import { api, errorMessage } from '../services/api'
import { formatDate, panelFor, statuses } from '../utils/complaints'
import { useApi } from '../utils/useApi'

export default function ComplaintDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const base = panelFor(user.role)
  const path = '/complaints/' + id
  const admin = user.role === 'admin'
  const canUpdate = user.role !== 'user'
  const [revision, setRevision] = useState(0)
  const [action, setAction] = useState('')
  const [failure, setFailure] = useState('')
  const [confirm, setConfirm] = useState(false)
  const complaint = useApi(path, revision)
  const subadmins = useApi(admin ? '/admin/subadmins' : null)

  async function save(event, operation) {
    event.preventDefault()
    setFailure('')
    setAction(operation)
    try {
      if (operation === 'delete') {
        await api.delete(path)
        toast.success('Complaint deleted.')
        navigate(base + '/complaints', { replace: true })
      } else {
        await api.patch(path + '/' + operation, Object.fromEntries(new FormData(event.currentTarget)))
        toast.success(operation === 'assign' ? 'Assignment saved.' : 'Status saved.')
        setRevision(value => value + 1)
      }
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setAction('')
    }
  }

  const item = complaint.data
  const activeSubadmins = subadmins.data?.filter(account => account.isActive) ?? []

  return <>
    <Link className="text-link back-link" to={base + '/complaints'}>Back to complaints</Link>
    <Heading title={item?.title ?? 'Complaint details'} description={item?.trackingId} action={item && <Badge value={item.status} />} />
    {complaint.loading && <Loading />}
    <ErrorText message={complaint.error} />
    {item && <div className="detail-grid">
      <section className="card form-card">
        <h2>Complaint information</h2>
        <dl className="record-meta">
          <div><dt>Category</dt><dd>{item.category}</dd></div><div><dt>Submitted</dt><dd>{formatDate(item.createdAt)}</dd></div>
          {canUpdate && <div><dt>Submitted by</dt><dd>{item.createdBy?.name || '—'}<small>{item.createdBy?.email}</small></dd></div>}
          {admin && <div><dt>Assigned to</dt><dd>{item.assignedTo?.name || 'Unassigned'}</dd></div>}
        </dl>
        <h3>Description</h3><p className="record-copy">{item.description}</p>
        <h3>Resolution remarks</h3><p className="record-copy">{item.resolution || 'No remarks have been added yet.'}</p>
      </section>
      {canUpdate && <div className="detail-controls">
        <form className="card form-card form-stack" onSubmit={event => save(event, 'status')}>
          <h2>Update status</h2>
          <Field label="Status"><Select name="status" defaultValue={item.status}>{statuses.map(status => <option key={status}>{status}</option>)}</Select></Field>
          <Field label="Resolution remarks"><textarea name="resolution" defaultValue={item.resolution} maxLength={4000} rows={4} placeholder="Required to mark as resolved" /></Field>
          <button className="button primary" disabled={Boolean(action)}>{action === 'status' ? 'Saving…' : 'Save status'}</button>
        </form>
        {admin && <>
          <form className="card form-card form-stack" onSubmit={event => save(event, 'assign')}>
            <h2>Assignment</h2>
            <ErrorText message={subadmins.error} />
            {subadmins.loading ? <Loading /> : activeSubadmins.length ? <>
              <Field label="Active sub-admin"><Select name="assignedTo" defaultValue={activeSubadmins.some(account => account._id === item.assignedTo?._id) ? item.assignedTo._id : ''} required>
                <option value="" disabled>Select a sub-admin</option>{activeSubadmins.map(account => <option key={account._id} value={account._id}>{account.name}</option>)}
              </Select></Field>
              <button className="button secondary" disabled={Boolean(action)}>{action === 'assign' ? 'Saving…' : 'Save assignment'}</button>
            </> : !subadmins.error && <p className="muted">No active sub-admins are available.</p>}
          </form>
          <button className="button danger-outline" onClick={() => { setFailure(''); setConfirm(true) }}>Delete complaint</button>
        </>}
        {!confirm && <ErrorText message={failure} />}
      </div>}
    </div>}
    {confirm && <Dialog title="Delete complaint?" close={() => { if (!action) setConfirm(false) }}>
      <form className="form-stack dialog-content" onSubmit={event => save(event, 'delete')}>
        <p>This permanently removes the complaint and its resolution record.</p>
        <ErrorText message={failure} />
        <div className="actions"><button className="button danger" disabled={Boolean(action)}>{action ? 'Deleting…' : 'Delete complaint'}</button><button type="button" className="button secondary" disabled={Boolean(action)} onClick={() => setConfirm(false)}>Cancel</button></div>
      </form>
    </Dialog>}
  </>
}
