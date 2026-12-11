import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { catatLoginSiswa, hapusSemuaFlagLogin } from '../lib/analytics'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchProfile = async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, role, class_id')
      .eq('id', userId)
      .single()

    if (error) {
      console.error('Gagal memuat profil:', error.message)
      setProfile(null)
      return null
    }
    setProfile(data)
    if (data?.role === 'siswa') catatLoginSiswa(data.id)
    return data
  }

  useEffect(() => {
    let mounted = true

    const init = async () => {
      setLoading(true)
      const { data: { session: currentSession } } = await supabase.auth.getSession()
      if (!mounted) return
      setSession(currentSession)
      if (currentSession?.user) {
        await fetchProfile(currentSession.user.id)
      } else {
        setProfile(null)
      }
      if (mounted) setLoading(false)
    }

    init()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      setSession(newSession)
      if (newSession?.user) {
        await fetchProfile(newSession.user.id)
      } else {
        setProfile(null)
        hapusSemuaFlagLogin()
      }
      setLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const signOut = async () => {
    await supabase.auth.signOut()
    hapusSemuaFlagLogin()
    setSession(null)
    setProfile(null)
  }

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    loading,
    isAuthenticated: !!session,
    signOut,
    refreshProfile: async () => {
      if (session?.user) return fetchProfile(session.user.id)
      return null
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider')
  return ctx
}
