import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Button, ErrorText, Field, Heading, Select } from '../../components/UI'
import { api, errorMessage } from '../../services/api'
import { categories } from '../../utils/complaints'

export default function NewComplaint() {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/complaints', Object.fromEntries(new FormData(event.currentTarget)))
      toast.success('Complaint submitted.')
      navigate('/user/complaints/' + data._id)
    } catch (error) {
      setError(errorMessage(error))
      setBusy(false)
    }
  }

  return <>
    <Heading title="New complaint" description="Describe the issue and choose the category that fits best." />
    <form className="card form-card form-stack" onSubmit={submit}>
      <Field label="Complaint title"><input name="title" maxLength={150} required /></Field>
      <Field label="Category"><Select name="category" defaultValue="" required><option value="" disabled>Select a category</option>{categories.map(category => <option key={category}>{category}</option>)}</Select></Field>
      <Field label="Description"><textarea name="description" rows={6} maxLength={4000} required /></Field>
      <ErrorText message={error} />
      <div className="actions"><Button disabled={busy}>{busy ? 'Submitting…' : 'Submit complaint'}</Button><Link className="button secondary" to="/user/complaints">Cancel</Link></div>
    </form>
  </>
}
