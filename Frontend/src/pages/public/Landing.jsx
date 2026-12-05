import { ClipboardList, Layers3, ListFilter, LockKeyhole, ShieldCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Brand } from '../../components/UI'
import { useAuth } from '../../context/AuthContext'
import { panelFor } from '../../utils/complaints'

const features = [
  [ClipboardList, 'One record per complaint', 'Give each issue a tracking ID, category and complete resolution record.'],
  [ListFilter, 'A clear work queue', 'Find the right complaint by tracking ID, title or status.'],
  [LockKeyhole, 'Role-based access', 'Keep complaint details available to the people responsible for handling them.'],
]

const roles = [
  ['User', 'Submit a complaint and follow its progress from your own dashboard.'],
  ['Sub Admin', 'Work through assigned complaints, update statuses and record resolutions.'],
  ['Super Admin', 'Assign incoming complaints and manage user and sub-admin accounts.'],
]

function DashboardPreview() {
  return <div className="preview-window" aria-label="Illustrative dashboard preview">
    <div className="preview-side"><Layers3 size={22} /><span className="preview-active" /><span /><span /></div>
    <div className="preview-body">
      <div className="preview-top"><span>Complaint workspace</span><span className="preview-avatar">R</span></div>
      <div className="preview-content">
        <div className="preview-label">Example workflow</div>
        <h2>All complaints</h2>
        <div className="preview-flow">{['Pending', 'In Progress', 'Resolved'].map(status => <Badge key={status} value={status} />)}</div>
        <div className="preview-record"><ClipboardList size={18} /><div><strong>Invoice review</strong><small>Billing · Example complaint</small></div><Badge value="In Progress" /></div>
        <div className="preview-record"><ShieldCheck size={18} /><div><strong>Service follow-up</strong><small>Service · Example complaint</small></div><Badge value="Resolved" /></div>
      </div>
    </div>
  </div>
}

export default function Landing() {
  const { user } = useAuth()
  const start = user ? panelFor(user.role) : '/register'
  return <div className="public-site">
    <header className="public-header"><div className="container public-nav">
      <Brand />
      <nav aria-label="Main navigation" className="public-links"><a href="#features">Features</a><a href="#workflow">How it works</a><a href="#access">Access levels</a></nav>
      <div className="actions">{!user && <Link className="button quiet" to="/login">Log in</Link>}<Link className="button primary" to={start}>{user ? 'Dashboard' : 'Register'}</Link></div>
    </div></header>
    <main>
      <section className="hero"><div className="container hero-grid">
        <div><div className="hero-tag">Complaint management</div><h1>Submit. Track.<br /><em>Resolve.</em></h1><p>Manage complaints from intake to resolution. Give users a clear status and give your team a shared place to follow up.</p>
          <div className="actions"><Link className="button primary" to={start}>{user ? 'Open dashboard' : 'Create an account'}</Link><a className="button secondary" href="#workflow">See how it works</a></div>
        </div>
        <DashboardPreview />
      </div></section>
      <section id="features" className="container marketing-section"><h2>Everything needed to handle a complaint</h2><div className="marketing-grid">
        {features.map(([Icon, title, description]) => <article key={title} className="marketing-card"><span className="feature-icon"><Icon size={22} /></span><h3>{title}</h3><p>{description}</p></article>)}
      </div></section>
      <section id="workflow" className="workflow"><div className="container marketing-section"><h2>How it works</h2><ol className="marketing-grid">
        <li><h3>Submit</h3><p>Choose a category, describe the issue and get a tracking ID.</p></li>
        <li><h3>Assign and track</h3><p>A super admin assigns the issue to a sub admin. The user can follow each status change.</p></li>
        <li><h3>Resolve</h3><p>The handler records what was done before marking the complaint resolved.</p></li>
      </ol></div></section>
      <section id="access" className="container marketing-section"><h2>Three access levels</h2><div className="marketing-grid">
        {roles.map(([role, description]) => <article key={role} className="marketing-card"><Users size={22} /><h3>{role}</h3><p>{description}</p></article>)}
      </div></section>
      <section className="container cta"><div><h2>Ready to submit a complaint?</h2><p>Get a tracking ID as soon as you file it.</p></div><Link className="button primary" to={start}>{user ? 'Go to dashboard' : 'Get started'}</Link></section>
    </main>
    <footer className="public-footer"><div className="container"><Brand /><span>Submit. Track. Resolve.</span></div></footer>
  </div>
}
