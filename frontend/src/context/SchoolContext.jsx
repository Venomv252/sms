import React, { createContext, useContext, useState, useEffect } from 'react'
import { apiGet } from '../api.js'

const SchoolContext = createContext({
  school: null,
  loading: true,
  error: null,
  refreshSchool: () => {},
})

export const useSchool = () => useContext(SchoolContext)

export function SchoolProvider({ children }) {
  const [school, setSchool] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadSchool = async () => {
    setLoading(true)
    setError(null)
    
    try {
      // Get user from session storage
      const userStr = sessionStorage.getItem('sms_authenticated_user')
      if (!userStr) {
        setSchool(null)
        setLoading(false)
        return
      }

      const user = JSON.parse(userStr)
      
      // If user already has school data, use it
      if (user.school) {
        setSchool(user.school)
        setLoading(false)
        return
      }

      // If user has schoolId but no school object, fetch from /auth/me
      if (user.schoolId) {
        const userData = await apiGet('/auth/me')
        if (userData.school) {
          setSchool(userData.school)
          
          // Update user data in session storage with school info
          const updatedUser = { ...user, school: userData.school }
          sessionStorage.setItem('sms_authenticated_user', JSON.stringify(updatedUser))
        }
      }
    } catch (err) {
      console.error('Error loading school:', err)
      setError(err.message || 'Failed to load school information')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSchool()

    // Listen for login events to refresh school data
    const handleLogin = () => loadSchool()
    window.addEventListener('sms:session-expired', () => setSchool(null))
    window.addEventListener('sms:login-success', handleLogin)

    return () => {
      window.removeEventListener('sms:session-expired', () => setSchool(null))
      window.removeEventListener('sms:login-success', handleLogin)
    }
  }, [])

  const contextValue = {
    school,
    loading,
    error,
    refreshSchool: loadSchool,
  }

  return (
    <SchoolContext.Provider value={contextValue}>
      {children}
    </SchoolContext.Provider>
  )
}

export default SchoolContext
