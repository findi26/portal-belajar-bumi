import { supabase } from './supabaseClient'

/**
 * Catat satu aktivitas belajar siswa ke tabel learning_events.
 * Fungsi ini sengaja tidak melempar error agar proses belajar tetap berjalan
 * walaupun tabel analitik belum tersedia atau koneksi sedang bermasalah.
 */
export async function catatAktivitas({ studentId, eventType, resource = null, durationSeconds = null, metadata = null }) {
  if (!studentId) return null

  const payload = {
    student_id: studentId,
    event_type: eventType,
    resource,
    duration_seconds: durationSeconds == null ? null : Math.max(0, Math.min(7200, Math.round(durationSeconds))),
    metadata,
  }

  const { error } = await supabase.from('learning_events').insert(payload)
  if (error) console.warn('Gagal mencatat aktivitas belajar:', error.message)
  return error
}

/**
 * Catat login siswa satu kali per sesi browser.
 * Flag disimpan di sessionStorage supaya refresh halaman tidak dihitung sebagai login baru.
 */
export function catatLoginSiswa(studentId) {
  if (!studentId) return
  const key = `lms-login-${studentId}`

  try {
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
  } catch {
    return
  }

  void (async () => {
    const { error } = await supabase.from('learning_events').insert({
      student_id: studentId,
      event_type: 'login',
      metadata: { source: 'portal' },
    })
    if (error) {
      console.warn('Gagal mencatat login siswa:', error.message)
      try { sessionStorage.removeItem(key) } catch { /* abaikan */ }
    }
  })()
}

export function hapusSemuaFlagLogin() {
  try {
    const keys = []
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i)
      if (key && key.startsWith('lms-login-')) keys.push(key)
    }
    keys.forEach((key) => sessionStorage.removeItem(key))
  } catch {
    /* sessionStorage tidak tersedia */
  }
}
