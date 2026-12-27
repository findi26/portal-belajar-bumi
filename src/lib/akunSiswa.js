// Aturan akun siswa yang dibuat guru. Harus sama dengan migrasi SQL 004:
// Supabase Auth memakai email internal tetap, sedangkan siswa mengetik username saja.

export const DOMAIN_EMAIL_SISWA = 'siswa.portalbelajarbumi.local'
export const POLA_USERNAME = /^[a-z0-9._]{3,30}$/
export const MIN_PANJANG_SANDI = 6

export function normalisasiUsername(nilai) {
  return String(nilai ?? '').trim().toLowerCase()
}

export function validasiUsername(nilai) {
  const username = normalisasiUsername(nilai)
  if (!username) return 'Username wajib diisi.'
  if (username.length < 3) return 'Username minimal 3 karakter.'
  if (username.length > 30) return 'Username maksimal 30 karakter.'
  if (!POLA_USERNAME.test(username)) {
    return 'Username hanya boleh berisi huruf kecil, angka, titik, dan garis bawah.'
  }
  return ''
}

/**
 * Ubah isian login (email atau username) menjadi email yang dipakai Supabase Auth.
 * Email asli (mengandung @) dipakai apa adanya dalam huruf kecil.
 */
export function emailLoginDari(identifier) {
  const bersih = String(identifier ?? '').trim().toLowerCase()
  if (!bersih) return ''
  if (bersih.includes('@')) return bersih
  return `${bersih}@${DOMAIN_EMAIL_SISWA}`
}

export function validasiAkunSiswa({ fullName, username, password, classId }) {
  const nama = String(fullName ?? '').trim()
  if (nama.length < 2) return 'Nama lengkap siswa minimal 2 karakter.'
  const galatUsername = validasiUsername(username)
  if (galatUsername) return galatUsername
  if (String(password ?? '').length < MIN_PANJANG_SANDI) {
    return `Kata sandi minimal ${MIN_PANJANG_SANDI} karakter.`
  }
  if (!classId) return 'Pilih kelas untuk siswa.'
  return ''
}
