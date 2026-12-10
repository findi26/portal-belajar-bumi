import { createClient } from '@supabase/supabase-js'

function cleanEnvValue(raw, keyName) {
  if (typeof raw !== 'string') return ''
  let val = raw.trim()
  const prefix = new RegExp(`^${keyName}\\s*=\\s*`, 'i')
  val = val.replace(prefix, '').trim()
  return val.replace(/^['"]|['"]$/g, '').trim()
}

function resolveValidUrl(candidate) {
  if (!candidate) return null
  try {
    const parsed = new URL(candidate)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return candidate
    }
  } catch {
    return null
  }
  return null
}

const rawUrl = cleanEnvValue(import.meta.env.VITE_SUPABASE_URL, 'VITE_SUPABASE_URL')
const rawKey = cleanEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY, 'VITE_SUPABASE_ANON_KEY')
const validUrl = resolveValidUrl(rawUrl)

if (!validUrl || !rawKey) {
  console.warn('Konfigurasi Supabase belum valid atau belum lengkap. Periksa VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.')
}

let client
try {
  client = createClient(
    validUrl || 'https://placeholder.supabase.co',
    rawKey || 'placeholder-key'
  )
} catch (err) {
  console.error('Gagal menginisialisasi Supabase client:', err)
  client = createClient('https://placeholder.supabase.co', 'placeholder-key')
}

export const isSupabaseConfigured = Boolean(validUrl && rawKey)
export const supabase = client
