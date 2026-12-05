import { Link } from 'react-router-dom'
import { Brand } from '../../components/UI'
import { useAuth } from '../../context/AuthContext'
import { panelFor } from '../../utils/complaints'

export default function Notice({ forbidden = false }) {
  const { user } = useAuth()
  return <div className="auth-page"><header><Brand /></header><main className="auth-card">
    <div className="hero-tag">{forbidden ? '403' : '404'}</div>
    <h1>{forbidden ? 'Access denied' : 'Page not found'}</h1>
    <p>{forbidden ? 'Your account does not have access to this page.' : 'The page may have moved or the address may be incorrect.'}</p>
    <Link className="button primary" to={user ? panelFor(user.role) : '/'}>{user ? 'Back to dashboard' : 'Back to home'}</Link>
  </main></div>
}
