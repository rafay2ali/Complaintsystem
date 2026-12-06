import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Brand, Button, ErrorText, Field, Loading } from '../../components/UI'
import { useAuth } from '../../context/AuthContext'
import { errorMessage } from '../../services/api'
import { panelFor } from '../../utils/complaints'

const loginOptions = [
  { label: 'User', title: 'Log in to ResolveDesk', description: 'Access your complaint workspace.' },
  { label: 'Sub-Admin', title: 'Sub-Admin login', description: 'Access your assigned complaints.' },
  { label: 'Admin', title: 'Admin login', description: 'Access the administration dashboard.' },
]

export default function AuthPage({ register = false }) {
  const { user, loading, sessionError, signIn } = useAuth()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [loginOption, setLoginOption] = useState(loginOptions[0])
  if (loading) return <Loading />
  if (user) return <Navigate to={panelFor(user.role)} replace />

  async function submit(event) {
    event.preventDefault()
    setError('')
    const { confirmPassword, ...values } = Object.fromEntries(new FormData(event.currentTarget))
    if (register && values.password !== confirmPassword) return setError('Passwords must match.')
    setBusy(true)
    try {
      const account = await signIn(register ? 'register' : 'login', values)
      navigate(panelFor(account.role), { replace: true })
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return <div className="auth-page"><header><Brand /></header><main className="auth-card">
    <h1>{register ? 'Create your account' : loginOption.title}</h1>
    <p>{register ? 'Submit complaints and follow their progress.' : loginOption.description}</p>
    {!register && <div className="login-options" role="group" aria-label="Login options">
      {loginOptions.map(option => <button key={option.label} type="button" aria-pressed={loginOption === option} disabled={busy}
        onClick={() => { setLoginOption(option); setError('') }}>{option.label}</button>)}
    </div>}
    <form className="form-stack" onSubmit={submit}>
      {register && <Field label="Full name"><input name="name" autoComplete="name" maxLength={100} required /></Field>}
      <Field label="Email"><input type="email" name="email" autoComplete="email" maxLength={254} required /></Field>
      <Field label="Password"><span className="password-wrap">
        <input type={visible ? 'text' : 'password'} name="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : undefined} required />
        <button type="button" className="icon-button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
      </span></Field>
      {register && <Field label="Confirm password"><input type={visible ? 'text' : 'password'} name="confirmPassword" autoComplete="new-password" minLength={8} required /></Field>}
      <ErrorText message={error || sessionError} />
      <Button className="full" disabled={busy}>{busy ? 'Please wait…' : register ? 'Register' : 'Log in'}</Button>
    </form>
    <p className="auth-switch">{register ? 'Already have an account? ' : 'New to ResolveDesk? '}<Link className="text-link" to={register ? '/login' : '/register'}>{register ? 'Log in' : 'Register'}</Link></p>
  </main></div>
}
