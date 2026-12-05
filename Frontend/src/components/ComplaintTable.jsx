import { Link } from 'react-router-dom'
import { Badge, Empty } from './UI'
import { formatDate } from '../utils/complaints'

export default function ComplaintTable({ complaints, base, showSubmitter }) {
  if (!complaints.length) return <Empty message="No complaints to display." />
  return <div className="table-wrap" tabIndex={0} aria-label="Complaints table">
    <table><thead><tr><th>Tracking ID</th><th>Title</th>{showSubmitter && <th>Submitted by</th>}<th>Category</th><th>Status</th><th>Submitted</th><th>Details</th></tr></thead>
      <tbody>{complaints.map(item => <tr key={item._id}>
        <td className="tracking">{item.trackingId}</td><td className="record-title">{item.title}</td>
        {showSubmitter && <td>{item.createdBy?.name || '—'}</td>}<td>{item.category}</td>
        <td><Badge value={item.status} /></td><td>{formatDate(item.createdAt)}</td>
        <td><Link className="text-link" to={base + '/complaints/' + item._id}>View<span className="sr-only"> {item.trackingId}</span></Link></td>
      </tr>)}</tbody>
    </table>
  </div>
}
