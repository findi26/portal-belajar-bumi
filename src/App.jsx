import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import LoginRegister from './pages/LoginRegister'
import StudentDashboard from './pages/siswa/StudentDashboard'
import TeacherDashboard from './pages/guru/TeacherDashboard'
import ProtectedRoute from './components/ProtectedRoute'
import MusicToggle from './components/MusicToggle'
import { sound } from './lib/sound'

export default function App() {
  useEffect(() => {
    const onClick = (e) => {
      const target = e.target.closest?.('button, a, [role="button"]')
      if (!target) return
      if (target.disabled) return
      // jangan bunyi saat drag chip (sudah ada suara sendiri)
      if (target.classList.contains('drag-chip')) return
      if (target.closest('[data-sound="custom"]')) return
      sound.click()
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  return (
    <>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginRegister mode="login" />} />
        <Route path="/register" element={<LoginRegister mode="register" />} />

        <Route
          path="/siswa"
          element={
            <ProtectedRoute allowedRole="siswa">
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/guru"
          element={
            <ProtectedRoute allowedRole="guru">
              <TeacherDashboard />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <MusicToggle />
    </>
  )
}
