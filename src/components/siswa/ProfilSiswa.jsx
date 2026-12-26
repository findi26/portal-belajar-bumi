import { useEffect, useState } from 'react'
import {
  User, School, Mail, ShieldCheck, Save, RefreshCw, CheckCircle2, Info,
  CalendarDays, KeyRound, Pencil,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import { sound } from '../../lib/sound'
import { formatTanggal } from '../../lib/cbt'

export default function ProfilSiswa() {
  const { profile, user, refreshProfile } = useAuth()
  const [classInfo, setClassInfo] = useState(null)
  const [classLoading, setClassLoading] = useState(false)
  const [nama, setNama] = useState('')
  const [menyimpan, setMenyimpan] = useState(false)
  const [pesan, setPesan] = useState('')
  const [galat, setGalat] = useState('')

  useEffect(() => {
    setNama(profile?.full_name || '')
  }, [profile?.full_name])

  useEffect(() => {
    let aktif = true
    const muatKelas = async () => {
      if (!profile?.class_id) {
        if (aktif) setClassInfo(null)
        return
      }
      setClassLoading(true)
      const { data, error } = await supabase
        .from('classes')
        .select('id, class_name, class_code')
        .eq('id', profile.class_id)
        .maybeSingle()
      if (!aktif) return
      if (error) console.error('Gagal memuat kelas profil:', error.message)
      setClassInfo(error ? null : data)
      setClassLoading(false)
    }
    muatKelas()
    return () => { aktif = false }
  }, [profile?.class_id])

  const simpanNama = async (e) => {
    e.preventDefault()
    const bersih = nama.trim()
    if (bersih.length < 2) {
      setGalat('Nama minimal 2 karakter.')
      setPesan('')
      return
    }
    if (bersih === (profile?.full_name || '').trim()) {
      setGalat('')
      setPesan('Nama tidak berubah.')
      return
    }
    setMenyimpan(true)
    setGalat('')
    setPesan('')
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: bersih })
      .eq('id', user?.id)
    setMenyimpan(false)
    if (error) {
      setGalat('Nama gagal disimpan. Periksa koneksi lalu coba lagi.')
      console.error('Gagal memperbarui nama:', error.message)
      sound.error()
      return
    }
    await refreshProfile()
    setPesan('Nama tampilan berhasil diperbarui.')
    sound.success()
  }

  const inisial = (profile?.full_name || 'S').trim().charAt(0).toUpperCase()

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <section className="card-surface" style={{ padding: 24 }}>
        <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ width: 88, height: 88, borderRadius: 28, background: 'linear-gradient(180deg, #B07EF0 0%, #9B5DE5 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Fredoka, sans-serif', fontSize: 38, fontWeight: 700, boxShadow: '0 6px 0 #7A3FC4', flexShrink: 0 }} aria-hidden="true">
            {inisial}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <p className="label-pill" style={{ margin: '0 0 8px 0', fontSize: 12 }}>
              <User size={14} /> Profil Siswa
            </p>
            <h2 style={{ margin: '0 0 4px 0', fontSize: 26, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', lineHeight: 1.25 }}>
              {profile?.full_name || 'Siswa'}
            </h2>
            <p style={{ margin: 0, color: '#7A5A30', fontSize: 14 }}>
              {classInfo ? `Kelas ${classInfo.class_name}` : 'Belum bergabung ke kelas'} - Akun siswa Portal Belajar Bumi
            </p>
          </div>
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18, alignItems: 'start' }}>
        <section className="card-surface" style={{ padding: 22 }}>
          <h3 style={{ margin: '0 0 14px 0', fontSize: 20, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Info size={19} /> Data Akun
          </h3>
          <div style={{ display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 16, background: '#FFFBF0', border: '2px solid #F0E2CD' }}>
              <Mail size={18} style={{ color: '#6B34B8', flexShrink: 0, marginTop: 2 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#8A6A3E', textTransform: 'uppercase', letterSpacing: '.03em' }}>Email</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#4A2C00', overflowWrap: 'anywhere' }}>{user?.email || '-'}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 16, background: '#FFFBF0', border: '2px solid #F0E2CD' }}>
              <ShieldCheck size={18} style={{ color: '#257A52', flexShrink: 0, marginTop: 2 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#8A6A3E', textTransform: 'uppercase', letterSpacing: '.03em' }}>Peran</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#4A2C00' }}>Siswa</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 16, background: '#FFFBF0', border: '2px solid #F0E2CD' }}>
              <School size={18} style={{ color: '#1F6FA3', flexShrink: 0, marginTop: 2 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#8A6A3E', textTransform: 'uppercase', letterSpacing: '.03em' }}>Kelas</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#4A2C00' }}>
                  {classLoading ? 'Memuat kelas...' : classInfo ? classInfo.class_name : 'Belum ada kelas'}
                </div>
                {classInfo && (
                  <div style={{ fontSize: 13, color: '#7A5A30', marginTop: 3 }}>
                    Kode kelas: <code style={{ background: '#fff', padding: '2px 8px', borderRadius: 6, fontWeight: 800, border: '1px solid #F0E2CD' }}>{classInfo.class_code}</code>
                  </div>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 16, background: '#FFFBF0', border: '2px solid #F0E2CD' }}>
              <CalendarDays size={18} style={{ color: '#B5541A', flexShrink: 0, marginTop: 2 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#8A6A3E', textTransform: 'uppercase', letterSpacing: '.03em' }}>Terdaftar Sejak</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#4A2C00' }}>{formatTanggal(user?.created_at, false)}</div>
              </div>
            </div>
          </div>
        </section>

        <section className="card-surface" style={{ padding: 22 }}>
          <h3 style={{ margin: '0 0 6px 0', fontSize: 20, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Pencil size={19} /> Ubah Nama Tampilan
          </h3>
          <p style={{ margin: '0 0 14px 0', color: '#7A5A30', fontSize: 14, lineHeight: 1.7 }}>
            Nama ini ditampilkan di dashboard, rekap nilai, dan hasil ujian CBT gurumu.
          </p>
          <form onSubmit={simpanNama} style={{ display: 'grid', gap: 10 }}>
            <div>
              <label htmlFor="namaTampilanSiswa" style={{ display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }}>
                Nama lengkap
              </label>
              <input
                id="namaTampilanSiswa"
                className="input-field"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Tulis nama lengkapmu"
                maxLength={80}
                disabled={menyimpan}
                autoComplete="name"
              />
            </div>
            <button type="submit" className="btn-primary" disabled={menyimpan || nama.trim().length < 2} style={{ minHeight: 46, padding: '10px 18px', fontSize: 15, justifySelf: 'start' }}>
              {menyimpan ? <RefreshCw size={17} className="spin-slow" /> : <Save size={17} />}
              {menyimpan ? 'Menyimpan...' : 'Simpan Nama'}
            </button>
          </form>

          {galat && <div className="notice-error" style={{ marginTop: 12 }}>{galat}</div>}
          {pesan && (
            <div className="notice-success" style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={17} style={{ flexShrink: 0 }} /> {pesan}
            </div>
          )}

          <div style={{ marginTop: 16, padding: '12px 14px', borderRadius: 16, background: '#F5EDFF', border: '2px solid #D9C2F7', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <KeyRound size={18} style={{ color: '#6B34B8', flexShrink: 0, marginTop: 2 }} />
            <p style={{ margin: 0, fontSize: 13, color: '#5B4326', lineHeight: 1.75 }}>
              Ingin pindah atau bergabung ke kelas lain? Gunakan tombol kelas di bagian kanan atas halaman. Pindah kelas tidak menghapus akun, nilai, maupun riwayat belajarmu. Peran akun tidak dapat diubah dari halaman ini demi keamanan.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
