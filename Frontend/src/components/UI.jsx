import { useEffect, useRef } from 'react'
import { ChevronDown, Inbox, Layers3, LoaderCircle, X } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Brand() {
  return <Link to="/" className="brand"><span className="brand-icon"><Layers3 size={20} /></span>ResolveDesk</Link>
}

export function Heading({ title, description, action }) {
  return <div className="page-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>
}

export function Button({ variant = 'primary', className = '', type = 'submit', ...props }) {
  return <button className={`button ${variant} ${className}`} type={type} {...props} />
}

export function StatCard({ label, value, icon: Icon, theme }) {
  return <article className="stat card"><span className={'stat-icon ' + theme}><Icon size={21} /></span><p>{label}</p><strong>{value}</strong></article>
}

export function Loading() {
  return <div className="state" role="status"><LoaderCircle className="spin" size={22} /> Loading…</div>
}

export function Empty({ message = 'No records found.' }) {
  return <div className="state"><Inbox size={24} /><p>{message}</p></div>
}

export function ErrorText({ message }) {
  return message ? <p className="error" role="alert">{message}</p> : null
}

export function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>
}

export function Select({ children, ...props }) {
  return <span className="select-wrap"><select {...props}>{children}</select><ChevronDown size={16} aria-hidden="true" /></span>
}

export function Badge({ value }) {
  return <span className={'badge ' + value.toLowerCase().replaceAll(' ', '-')}>{value}</span>
}

export function Dialog({ title, children, close }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  return <dialog ref={ref} onCancel={event => { event.preventDefault(); close() }} aria-labelledby="dialog-title">
    <div className="card-head"><h2 id="dialog-title">{title}</h2><button className="icon-button" type="button" onClick={close} aria-label="Close dialog"><X size={20} /></button></div>
    {children}
  </dialog>
}
