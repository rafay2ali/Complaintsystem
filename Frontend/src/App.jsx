import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import DashboardLayout from './layouts/DashboardLayout'
import Protected from './routes/Protected'
import Landing from './pages/public/Landing'
import AuthPage from './pages/public/AuthPage'
import Notice from './pages/public/Notice'
import Dashboard from './pages/Dashboard'
import Complaints from './pages/Complaints'
import ComplaintDetail from './pages/ComplaintDetail'
import Profile from './pages/Profile'
import NewComplaint from './pages/user/NewComplaint'
import Accounts from './pages/admin/Accounts'

export default function App() {
  return <BrowserRouter><AuthProvider>
    <Routes>
      <Route index element={<Landing />} />
      <Route path="login" element={<AuthPage key="login" />} />
      <Route path="register" element={<AuthPage key="register" register />} />
      <Route path="unauthorized" element={<Notice forbidden />} />
      {['user', 'subadmin', 'admin'].map(role => <Route key={role} element={<Protected role={role} />}>
        <Route path={role} element={<DashboardLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="complaints" element={<Complaints />} />
          <Route path="complaints/:id" element={<ComplaintDetail />} />
          <Route path="profile" element={<Profile />} />
          {role === 'user' && <Route path="new" element={<NewComplaint />} />}
          {role === 'admin' && <>
            <Route path="users" element={<Accounts key="users" />} />
            <Route path="subadmins" element={<Accounts key="subadmins" subadmins />} />
          </>}
        </Route>
      </Route>)}
      <Route path="*" element={<Notice />} />
    </Routes>
    <Toaster position="top-right" />
  </AuthProvider></BrowserRouter>
}
