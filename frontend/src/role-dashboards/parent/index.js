import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import ChildTransport from './pages/ChildTransport.jsx'

export default function ParentDashboard() {
  return (
    <Layout>
      <Routes>
        <Route path='/' element={<Dashboard />} />
        <Route path='/profile' element={<div className='superadmin-empty'>Profile page - Coming soon</div>} />
        <Route path='/schedule' element={<div className='superadmin-empty'>Schedule page - Coming soon</div>} />
        <Route path='/attendance' element={<div className='superadmin-empty'>Attendance page - Coming soon</div>} />
        <Route path='/homework' element={<div className='superadmin-empty'>Homework page - Coming soon</div>} />
        <Route path='/results' element={<div className='superadmin-empty'>Results page - Coming soon</div>} />
        <Route path='/performance' element={<div className='superadmin-empty'>Performance page - Coming soon</div>} />
        <Route path='/fees' element={<div className='superadmin-empty'>Fees page - Coming soon</div>} />
        <Route path='/transport' element={<ChildTransport />} />
        <Route path='/notifications' element={<div className='superadmin-empty'>Notifications page - Coming soon</div>} />
        <Route path='/announcements' element={<div className='superadmin-empty'>Announcements page - Coming soon</div>} />
        <Route path='/complaints' element={<div className='superadmin-empty'>Complaints page - Coming soon</div>} />
        <Route path='/circulars' element={<div className='superadmin-empty'>Circulars page - Coming soon</div>} />
        <Route path='/messages' element={<div className='superadmin-empty'>Messages page - Coming soon</div>} />
      </Routes>
    </Layout>
  )
}
