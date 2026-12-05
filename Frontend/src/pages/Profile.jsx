import { useState } from 'react'
import toast from 'react-hot-toast'
import { ErrorText, Field, Heading, Loading } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import { api, errorMessage } from '../services/api'
import { roleNames } from '../utils/complaints'
import { useApi } from '../utils/useApi'

export default function Profile() {
  const { setUser } = useAuth()
  const profile = useApi('/users/profile')
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')

  async function update(event) {
    event.preventDefault()
    setBusy(true)
    setFailure('')
    try {
      const { data } = await api.patch('/users/profile', Object.fromEntries(new FormData(event.currentTarget)))
      setUser(data)
      toast.success('Profile updated.')
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return <>
    <Heading title="Profile" description="Update your name and email address." />
    {profile.loading && <Loading />}
    <ErrorText message={profile.error} />
    {profile.data && <form className="card form-card form-stack" onSubmit={update}>
      <Field label="Full name"><input name="name" defaultValue={profile.data.name} maxLength={100} required /></Field>
      <Field label="Email"><input name="email" type="email" defaultValue={profile.data.email} maxLength={254} required /></Field>
      <Field label="Access level"><input value={roleNames[profile.data.role]} readOnly /></Field>
      <ErrorText message={failure} />
      <button className="button primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
    </form>}
  </>
}
