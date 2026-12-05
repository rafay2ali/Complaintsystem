import { useState } from 'react'
import { ClipboardList, LayoutDashboard, LogOut, Menu, Plus, Shield, UserRound, Users, X } from 'lucide-react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Brand } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../services/api'
import { panelFor, roleNames } from '../utils/complaints'

const roleLinks = {
  user: [['/new', 'New Complaint', Plus], ['/complaints', 'My Complaints', ClipboardList]],
  subadmin: [['/complaints', 'Assigned Complaints', ClipboardList]],
  admin: [['/complaints', 'All Complaints', ClipboardList], ['/users', 'Users', Users], ['/subadmins', 'Sub Admins', Shield]],
}

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuPath, setMenuPath] = useState(null)
  const [signingOut, setSigningOut] = useState(false)
  const base = panelFor(user.role)
  const open = menuPath === location.key
  const close = () => setMenuPath(null)
  const links = [['', 'Dashboard', LayoutDashboard], ...roleLinks[user.role], ['/profile', 'Profile', UserRound]]

  async function signOut() {
    setSigningOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error(errorMessage(error))
      setSigningOut(false)
    }
  }

  return <div className="shell">
    {open && <button type="button" className="nav-overlay" onClick={close} aria-label="Close navigation" />}
    <aside className={'sidebar' + (open ? ' open' : '')}>
      <div className="side-brand"><Brand /><button className="icon-button mobile-only" onClick={close} aria-label="Close navigation"><X size={20} /></button></div>
      <p className="side-caption">Workspace</p>
      <nav aria-label="Dashboard navigation">{links.map(([path, label, Icon]) =>
        <NavLink key={path} end={!path} to={base + path} onClick={close}><Icon size={18} />{label}</NavLink>)}
      </nav>
      <button className="signout" onClick={signOut} disabled={signingOut}><LogOut size={18} />Logout</button>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <div className="topbar-title"><button className="icon-button mobile-only" onClick={() => setMenuPath(open ? null : location.key)} aria-label="Open navigation" aria-expanded={open}><Menu size={22} /></button><span>{roleNames[user.role]} workspace</span></div>
        <div className="identity"><span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span><span>{user.name}</span></div>
      </header>
      <main className="dashboard-content"><Outlet /></main>
    </div>
  </div>
}
