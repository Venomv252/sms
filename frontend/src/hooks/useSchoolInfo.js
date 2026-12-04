import { useSchool } from '../context/SchoolContext.jsx'

/**
 * Custom hook to easily access school information with fallbacks
 * Returns school data with convenient helper methods
 */
export function useSchoolInfo() {
  const { school, loading, error } = useSchool()

  return {
    school,
    loading,
    error,
    
    // School name with fallback
    schoolName: school?.name || 'School',
    
    // Short school name (first 2-3 words)
    shortSchoolName: school?.name 
      ? (school.name.split(' ').length <= 3 
          ? school.name 
          : school.name.split(' ').slice(0, 2).join(' ')
        )
      : 'School',
    
    // School code
    schoolCode: school?.code || '',
    
    // School address
    schoolAddress: school?.address || '',
    
    // School initials for logo
    schoolInitials: school?.name 
      ? (school.name.split(' ').length >= 2
          ? school.name.split(' ')[0][0] + school.name.split(' ')[1][0]
          : school.name.substring(0, 2).toUpperCase()
        )
      : 'SI',
    
    // School email domain (derived from code or default)
    schoolEmailDomain: school?.code 
      ? `@${school.code.toLowerCase()}.com`
      : '@school.com',
  }
}

export default useSchoolInfo
