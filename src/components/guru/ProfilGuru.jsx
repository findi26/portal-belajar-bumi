import { useEffect, useState } from 'react'
import {
  User, Mail, ShieldCheck, Save, RefreshCw, CheckCircle2, Info, Pencil,
  Users, BookOpen, ListChecks, CalendarDays, KeyRound,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import { sound } from '../../lib/sound'
import { formatTanggal } from '../../lib/cbt'
import { SUBTOPICS } from '../../lib/curriculum'

export default function ProfilGuru() {
  const { profile, user, refreshProfile } = useAuth()
  const [nama, setNama] = useState('')
  const [menyimpan, setMenyimpan] = useState(false)
  const [pesan, setPesan] = useState('')
  const [galat, setGalat] = useState('')
  const [ringkasan, setRingkasan] = useState({ kelas: null, bank: null, cbt: null })

  useEffect(() => {
    setNama(profile?.full_name || '')
  }, [profile?.full_name])

  useEffect(() => {
    let aktif = true
    const muatRingkasan = async () => {
      if (!user?.id) return
      const [kelasRes, bankRes, cbtRes] = await Promise.all([
        supabase.from('classes').select('id', { count: 'exact', head: true }).eq('teacher_id', user.id),
        supabase.from('questions').select('id', { count: 'exact', head: true }).eq('category', 'bank_soal'),
        supabase.from('questions').select('id', { count: 'exact', head: true }).eq('category', 'cbt'),
      ])
      if (!aktif) return
      if (kelasRes.error) console.warn('Gagal menghitung kelas:', kelasRes.error.message)
      if (bankRes.error) console.warn('Gagal menghitung soal bank soal:', bankRes.error.message)
      if (cbtRes.error) console.warn('Gagal menghitung soal CBT:', cbtRes.error.message)
      setRingkasan({
        kelas: kelasRes.error ? null : (kelasRes.count ?? 0),
        bank: bankRes.error ? null : (bankRes.count ?? 0),
        cbt: cbtRes.error ? null : (cbtRes.count ?? 0),
      })
    }
    muatRingkasan()
    return () => { aktif = false }
  }, [user?.id])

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
      console.error('Gagal memperbarui nama guru:', error.message)
      sound.error()
      return
    }
    await refreshProfile()
    setPesan('Nama tampilan berhasil diperbarui.')
    sound.success()
  }

  const inisial = (profile?.full_name || 'G').trim().charAt(0).toUpperCase()
  const kartuRingkasan = [
    { label: 'Kelas Dikelola', nilai: ringkasan.kelas, icon: Users, warna: '#6B34B8', bg: '#F5EDFF', border: '#D9C2F7' },
    { label: 'Soal Bank Soal', nilai: ringkasan.bank, icon: BookOpen, warna: '#1F6FA3', bg: '#E9F5FF', border: '#B9DFF7' },
    { label: 'Soal CBT', nilai: ringkasan.cbt, icon: ListChecks, warna: '#257A52', bg: '#E8F8F0', border: '#B7E8CC' },
  ]

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <section className="card-surface" style={{ padding: 24 }}>
        <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ width: 88, height: 88, borderRadius: 28, background: 'linear-gradient(180deg, #B07EF0 0%, #9B5DE5 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Fredoka, sans-serif', fontSize: 38, fontWeight: 700, boxShadow: '0 6px 0 #7A3FC4', flexShrink: 0 }} aria-hidden="true">
            {inisial}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <p className="label-pill" style={{ margin: '0 0 8px 0', fontSize: 12 }}>
              <User size={14} /> Profil Guru
            </p>
            <h2 style={{ margin: '0 0 4px 0', fontSize: 26, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', lineHeight: 1.25 }}>
              {profile?.full_name || 'Guru'}
            </h2>
            <p style={{ margin: 0, color: '#7A5A30', fontSize: 14 }}>
              Pengelola Kelas Digital Petualangan Bawah Tanah Bumi - Guru IPAS Kelas V
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginTop: 18 }}>
          {kartuRingkasan.map((k) => {
            const Icon = k.icon
            return (
              <div key={k.label} style={{ padding: '13px 14px', borderRadius: 17, background: k.bg, border: `2px solid ${k.border}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 800, color: k.warna, textTransform: 'uppercase', letterSpacing: '.03em' }}>
                  <Icon size={14} /> {k.label}
                </div>
                <div style={{ fontFamily: 'Fredoka, sans-serif', fontSize: 28, lineHeight: 1.2, color: '#4A2C00', marginTop: 3 }}>
                  {k.nilai == null ? '-' : k.nilai}
                </div>
              </div>
            )
          })}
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
                <div style={{ fontSize: 15, fontWeight: 700, color: '#4A2C00' }}>Guru</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 16, background: '#FFFBF0', border: '2px solid #F0E2CD' }}>
              <CalendarDays size={18} style={{ color: '#B5541A', flexShrink: 0, marginTop: 2 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#8A6A3E', textTransform: 'uppercase', letterSpacing: '.03em' }}>Terdaftar Sejak</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#4A2C00' }}>{formatTanggal(user?.created_at, false)}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 16, background: '#FFFBF0', border: '2px solid #F0E2CD' }}>
              <KeyRound size={18} style={{ color: '#1F6FA3', flexShrink: 0, marginTop: 2 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#8A6A3E', textTransform: 'uppercase', letterSpacing: '.03em' }}>Subtopik Kurikulum</div>
                <div style={{ fontSize: 13.5, color: '#5B4326', lineHeight: 1.7 }}>
                  {SUBTOPICS.map((s) => s.label).join('; ')}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="card-surface" style={{ padding: 22 }}>
          <h3 style={{ margin: '0 0 6px 0', fontSize: 20, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Pencil size={19} /> Ubah Nama Tampilan
          </h3>
          <p style={{ margin: '0 0 14px 0', color: '#7A5A30', fontSize: 14, lineHeight: 1.7 }}>
            Nama ini ditampilkan di header dashboard dan halaman kelas yang kamu kelola.
          </p>
          <form onSubmit={simpanNama} style={{ display: 'grid', gap: 10 }}>
            <div>
              <label htmlFor="namaTampilanGuru" style={{ display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }}>
                Nama lengkap dan gelar
              </label>
              <input
                id="namaTampilanGuru"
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
            <ShieldCheck size={18} style={{ color: '#6B34B8', flexShrink: 0, marginTop: 2 }} />
            <p style={{ margin: 0, fontSize: 13, color: '#5B4326', lineHeight: 1.75 }}>
              Peran akun guru dikunci di database demi keamanan data nilai siswa. Perubahan peran hanya dapat dilakukan oleh administrator database.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
