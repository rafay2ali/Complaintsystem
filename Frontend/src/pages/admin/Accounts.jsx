import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import toast from 'react-hot-toast'
import { Badge, Dialog, Empty, ErrorText, Field, Heading, Loading } from '../../components/UI'
import { api, errorMessage } from '../../services/api'
import { formatDate } from '../../utils/complaints'
import { useApi } from '../../utils/useApi'

const creating = 'create'

export default function Accounts({ subadmins = false }) {
  const path = '/admin/' + (subadmins ? 'subadmins' : 'users')
  const [search, setSearch] = useState('')
  const [revision, setRevision] = useState(0)
  const [editing, setEditing] = useState(null)
  const [statusTarget, setStatusTarget] = useState(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const { data, loading, error } = useApi(path + '?' + new URLSearchParams({ search }), revision)

  function close() {
    if (busy) return
    setEditing(null)
    setStatusTarget(null)
    setFailure('')
  }

  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setFailure('')
    try {
      if (statusTarget) {
        await api.patch(path + '/' + statusTarget._id + '/status', { isActive: !statusTarget.isActive })
        toast.success('Account status updated.')
      } else {
        const values = Object.fromEntries(new FormData(event.currentTarget))
        if (editing === creating) await api.post(path, values)
        else await api.patch(path + '/' + editing._id, values)
        toast.success(editing === creating ? 'Sub-admin created.' : 'Sub-admin updated.')
      }
      setRevision(value => value + 1)
      close()
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return <>
    <Heading title={subadmins ? 'Sub admins' : 'Users'} description={subadmins ? 'Manage accounts and see assigned complaint counts.' : 'Find user accounts and manage their access.'} action={subadmins &&
      <button className="button primary" onClick={() => setEditing(creating)}><Plus size={18} />Add sub-admin</button>} />
    <section className="card">
      <div className="filters"><label className="search"><Search size={18} /><input aria-label="Search accounts" placeholder="Search by name or email" value={search} maxLength={100} onChange={event => setSearch(event.target.value)} /></label></div>
      {loading && <Loading />}
      <ErrorText message={error} />
      {data?.length === 0 && <Empty message="No accounts found." />}
      {data?.length > 0 && <div className="table-wrap" tabIndex={0} aria-label="Accounts table">
        <table><thead><tr><th>Name</th><th>Email</th><th>Status</th>{subadmins && <th>Assigned</th>}<th>Joined</th><th>Actions</th></tr></thead>
          <tbody>{data.map(account => <tr key={account._id}>
            <td className="record-title">{account.name}</td><td>{account.email}</td><td><Badge value={account.isActive ? 'Active' : 'Inactive'} /></td>
            {subadmins && <td>{account.assignedCount}</td>}<td>{formatDate(account.createdAt)}</td>
            <td><div className="actions">
              {subadmins && <button className="text-link" onClick={() => setEditing(account)}>Edit</button>}
              <button className="text-link" onClick={() => setStatusTarget(account)}>{account.isActive ? 'Deactivate' : 'Activate'}</button>
            </div></td>
          </tr>)}</tbody>
        </table>
      </div>}
    </section>
    {editing && <Dialog title={editing === creating ? 'Add sub-admin' : 'Edit sub-admin'} close={close}>
      <form className="form-stack dialog-content" onSubmit={save}>
        <Field label="Full name"><input name="name" defaultValue={editing.name} maxLength={100} required /></Field>
        <Field label="Email"><input name="email" type="email" defaultValue={editing.email} maxLength={254} required /></Field>
        {editing === creating && <Field label="Password"><input name="password" type="password" autoComplete="new-password" minLength={8} required /></Field>}
        <ErrorText message={failure} />
        <div className="actions"><button className="button primary" disabled={busy}>{busy ? 'Saving…' : 'Save account'}</button><button type="button" className="button secondary" onClick={close} disabled={busy}>Cancel</button></div>
      </form>
    </Dialog>}
    {statusTarget && <Dialog title={statusTarget.isActive ? 'Deactivate account?' : 'Activate account?'} close={close}>
      <form className="form-stack dialog-content" onSubmit={save}>
        <p>{statusTarget.isActive ? 'This account will lose access to the workspace.' : 'This account will be able to access the workspace again.'}</p>
        <strong>{statusTarget.name}</strong>
        <ErrorText message={failure} />
        <div className="actions"><button className={'button ' + (statusTarget.isActive ? 'danger' : 'primary')} disabled={busy}>{busy ? 'Saving…' : statusTarget.isActive ? 'Deactivate' : 'Activate'}</button><button type="button" className="button secondary" onClick={close} disabled={busy}>Cancel</button></div>
      </form>
    </Dialog>}
  </>
}
