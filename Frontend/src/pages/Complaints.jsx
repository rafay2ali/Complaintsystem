import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ErrorText, Heading, Loading, Select } from '../components/UI'
import ComplaintTable from '../components/ComplaintTable'
import { useAuth } from '../context/AuthContext'
import { categories, panelFor, statuses } from '../utils/complaints'
import { useApi } from '../utils/useApi'

const titles = { user: 'My complaints', subadmin: 'Assigned complaints', admin: 'All complaints' }

export default function Complaints() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [category, setCategory] = useState('')
  const query = new URLSearchParams({ search, status, category })
  const { data, loading, error } = useApi('/complaints?' + query)
  const base = panelFor(user.role)

  return <>
    <Heading title={titles[user.role]} description="Search by title or tracking ID and filter by status." action={user.role === 'user' &&
      <Link className="button primary" to={base + '/new'}><Plus size={18} />New complaint</Link>} />
    <section className="card">
      <div className="filters">
        <label className="search"><Search size={18} /><input aria-label="Search complaints" placeholder="Search complaints" maxLength={100} value={search} onChange={event => setSearch(event.target.value)} /></label>
        <Select aria-label="Filter by status" value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">All statuses</option>{statuses.map(value => <option key={value}>{value}</option>)}
        </Select>
        {user.role === 'admin' && <Select aria-label="Filter by category" value={category} onChange={event => setCategory(event.target.value)}>
          <option value="">All categories</option>{categories.map(value => <option key={value}>{value}</option>)}
        </Select>}
      </div>
      {loading && <Loading />}
      <ErrorText message={error} />
      {data && <ComplaintTable complaints={data} base={base} showSubmitter={user.role !== 'user'} />}
    </section>
  </>
}
