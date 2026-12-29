import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, allowedRole }) {
  const { loading, isAuthenticated, profile } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#5A6773', fontFamily: 'Nunito, sans-serif' }}>
        <p>Memuat halaman...</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }

  if (allowedRole && profile?.role !== allowedRole) {
    // Arahkan ke dashboard yang sesuai perannya
    if (profile?.role === 'guru') return <Navigate to="/guru" replace />
    if (profile?.role === 'siswa') return <Navigate to="/siswa" replace />
    return <Navigate to="/" replace />
  }

  return children
}
