import { CheckCircle2, ClipboardList, Clock3, LoaderCircle, Plus, Shield, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ErrorText, Heading, Loading, StatCard } from '../components/UI'
import ComplaintTable from '../components/ComplaintTable'
import { useAuth } from '../context/AuthContext'
import { panelFor } from '../utils/complaints'
import { useApi } from '../utils/useApi'

export default function Dashboard() {
  const { user } = useAuth()
  const { data, loading, error } = useApi('/dashboard/stats')
  const admin = user.role === 'admin'
  const base = panelFor(user.role)
  const metrics = data ? [
    [user.role === 'subadmin' ? 'Assigned complaints' : 'Total complaints', data.total, ClipboardList, 'indigo'],
    ['Pending', data.byStatus.Pending, Clock3, 'amber'],
    ['In progress', data.byStatus['In Progress'], LoaderCircle, 'blue'],
    ['Resolved', data.byStatus.Resolved, CheckCircle2, 'green'],
    ...(admin ? [['Users', data.users, Users, 'indigo'], ['Sub admins', data.subadmins, Shield, 'blue']] : []),
  ] : []

  return <>
    <Heading title="Dashboard" description={'Welcome, ' + user.name + '.'} action={user.role === 'user' &&
      <Link className="button primary" to={base + '/new'}><Plus size={18} />New complaint</Link>} />
    {loading && <Loading />}
    <ErrorText message={error} />
    {data && <>
      <div className="stats-grid">{metrics.map(([label, value, icon, theme]) =>
        <StatCard key={label} label={label} value={value} icon={icon} theme={theme} />)}</div>
      <section className="card">
        <div className="card-head"><h2>Recent {user.role === 'subadmin' ? 'assigned ' : ''}complaints</h2><Link className="text-link" to={base + '/complaints'}>View all</Link></div>
        <ComplaintTable complaints={data.recent} base={base} showSubmitter={user.role !== 'user'} />
      </section>
    </>}
  </>
}
