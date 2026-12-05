export const categories = ['Technical', 'Service', 'Billing', 'General', 'Other']
export const statuses = ['Pending', 'In Progress', 'Resolved']
export const roleNames = { user: 'User', subadmin: 'Sub Admin', admin: 'Super Admin' }

const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
export const formatDate = value => value ? formatter.format(new Date(value)) : '—'
export const panelFor = role => '/' + role
