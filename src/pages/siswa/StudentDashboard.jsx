import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BookOpen, Image, PlayCircle, Layers, Gamepad2, FileQuestion, ClipboardList, History, LogOut, Compass, User, School, ArrowRightLeft, X, DoorOpen, ExternalLink, MousePointerClick } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import ScrapbookViewer from '../../components/ScrapbookViewer'
import InteractivePoster from '../../components/InteractivePoster'
import JourneyToCore from '../../components/JourneyToCore'
import GamePetualangan from '../../components/game/GamePetualangan'
import BankSoal from '../../components/BankSoal'
import CBTDashboard from '../../components/cbt/CBTDashboard'
import RiwayatNilai from '../../components/siswa/RiwayatNilai'
import ProfilSiswa from '../../components/siswa/ProfilSiswa'
import Molie from '../../components/Molie'
import { sound } from '../../lib/sound'
import { catatAktivitas } from '../../lib/analytics'

const MENU_STORAGE_KEY = 'portal-bumi-siswa-menu'

const MENU = [
  { id: 'scrapbook', label: 'Scrapbook Digital', icon: BookOpen, desc: 'Mengenal susunan lapisan bumi' },
  { id: 'poster', label: 'Poster Interaktif', icon: Image, desc: 'Ciri tiap lapisan bumi' },
  { id: 'video', label: 'Video Pembelajaran', icon: PlayCircle, desc: 'Pergerakan mantel dan lempeng' },
  { id: 'simulasi', label: 'Misi Inti Bumi', icon: Layers, desc: 'Turun dari kerak bumi sampai inti bersama Molie' },
  { id: 'game', label: 'Game Petualangan', icon: Gamepad2, desc: 'Belajar lewat permainan' },
  { id: 'banksoal', label: 'Bank Soal', icon: FileQuestion, desc: 'Latihan mandiri 4 subtopik dengan pembahasan' },
  { id: 'cbt', label: 'Ujian CBT', icon: ClipboardList, desc: 'Ujian akhir 40 soal dengan timer dan penilaian server' },
  { id: 'riwayat', label: 'Riwayat Nilai', icon: History, desc: 'Semua nilai dan hasil ujianmu di satu tempat' },
  { id: 'profil', label: 'Profil', icon: User, desc: 'Data akun, kelas, dan nama tampilan' },
]

const MENU_TANPA_ANALITIK = ['riwayat', 'profil']

function menuAwal() {
  try {
    const tersimpan = localStorage.getItem(MENU_STORAGE_KEY)
    if (tersimpan && MENU.some((m) => m.id === tersimpan)) return tersimpan
  } catch {
    /* localStorage tidak tersedia */
  }
  return 'scrapbook'
}

export default function StudentDashboard() {
  const { profile, signOut, user, refreshProfile } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const fiturUrl = searchParams.get('fitur')
  const [active, setActive] = useState(() => (MENU.some((m) => m.id === fiturUrl) ? fiturUrl : menuAwal()))
  const [classInfo, setClassInfo] = useState(null)
  const [classLoading, setClassLoading] = useState(false)
  const [openKelas, setOpenKelas] = useState(false)

  useEffect(() => {
    if (fiturUrl && MENU.some((m) => m.id === fiturUrl)) setActive(fiturUrl)
  }, [fiturUrl])

  useEffect(() => {
    let aktif = true
    const muatKelas = async () => {
      if (!profile?.class_id) {
        if (aktif) {
          setClassInfo(null)
          setClassLoading(false)
        }
        return
      }
      setClassLoading(true)
      const { data, error } = await supabase
        .from('classes')
        .select('id, class_name, class_code')
        .eq('id', profile.class_id)
        .maybeSingle()
      if (!aktif) return
      if (error) console.error('Gagal memuat kelas siswa:', error.message)
      setClassInfo(error ? null : data)
      setClassLoading(false)
    }
    muatKelas()
    return () => { aktif = false }
  }, [profile?.class_id])

  const pindahMenu = (id) => {
    if (id === active) return
    sound.back()
    setActive(id)
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set('fitur', id)
      return next
    }, { replace: true })
    try { localStorage.setItem(MENU_STORAGE_KEY, id) } catch { /* localStorage tidak tersedia */ }
  }

  const renderContent = () => {
    switch (active) {
      case 'scrapbook':
        return <ScrapbookViewer />
      case 'poster':
        return <InteractivePoster />
      case 'video':
        return <VideoPembelajaran />
      case 'simulasi':
        return <JourneyToCore studentId={user?.id} />
      case 'game':
        return <GamePetualangan userId={user?.id} />
      case 'banksoal':
        return <BankSoal studentId={user?.id} />
      case 'cbt':
        return <CBTDashboard studentId={user?.id} />
      case 'riwayat':
        return <RiwayatNilai studentId={user?.id} />
      case 'profil':
        return <ProfilSiswa />
      default:
        return <ScrapbookViewer />
    }
  }

  const activeItem = MENU.find((m) => m.id === active)

  useEffect(() => {
    const studentId = user?.id
    if (!studentId || MENU_TANPA_ANALITIK.includes(active)) return

    const label = MENU.find((m) => m.id === active)?.label || active
    catatAktivitas({
      studentId,
      eventType: 'material_view',
      resource: active,
      metadata: { label },
    })

    let detik = 0
    let mulai = document.visibilityState === 'visible' ? Date.now() : 0

    const kumpulkan = () => {
      if (!mulai) return
      const tambahan = Math.floor((Date.now() - mulai) / 1000)
      if (tambahan > 0) {
        detik += tambahan
        mulai = Date.now()
      }
    }

    const simpan = () => {
      if (detik < 1) return
      const total = detik
      detik = 0
      catatAktivitas({
        studentId,
        eventType: 'time_spent',
        resource: active,
        durationSeconds: total,
        metadata: { label },
      })
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        mulai = Date.now()
      } else {
        kumpulkan()
        simpan()
        mulai = 0
      }
    }

    const timer = setInterval(() => {
      kumpulkan()
      simpan()
    }, 60000)

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('beforeunload', simpan)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('beforeunload', simpan)
      kumpulkan()
      simpan()
    }
  }, [active, user?.id])

  return (
    <div style={{ minHeight: '100vh', display: 'flex' }}>
      <aside className="siswa-sidebar" style={{ width: 286, background: '#FFF8ED', borderRight: '3px solid #E4D5C0', padding: 18, display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, padding: '4px 4px 16px', borderBottom: '2px dashed #E4D5C0' }}>
          <div style={{ width: 46, height: 46, borderRadius: 16, background: 'linear-gradient(180deg, #B07EF0 0%, #9B5DE5 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 5px 0 #7A3FC4', flexShrink: 0 }}>
            <Compass size={22} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: 'Fredoka, sans-serif', fontSize: 17, color: '#4A2C00', lineHeight: 1.2 }}>Kelas Digital</div>
            <div style={{ fontSize: 12, color: '#7A5A30', fontWeight: 600 }}>Ruang Belajar Siswa</div>
          </div>
        </div>

        <nav aria-label="Menu siswa" style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, overflowY: 'auto', paddingRight: 2 }}>
          {MENU.map((item) => {
            const Icon = item.icon
            const isActive = active === item.id
            return (
              <button
                key={item.id}
                onClick={() => pindahMenu(item.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
                  borderRadius: 16, border: 'none', cursor: 'pointer', textAlign: 'left',
                  background: isActive ? 'linear-gradient(180deg, #B07EF0 0%, #9B5DE5 100%)' : '#FFFFFF',
                  color: isActive ? '#fff' : '#5B4326',
                  fontWeight: 700, fontSize: 15, fontFamily: 'Fredoka, sans-serif',
                  boxShadow: isActive ? '0 5px 0 #7A3FC4, 0 8px 14px rgba(122,63,196,.22)' : '0 4px 0 #E9DCC9',
                  transition: 'transform .12s ease, box-shadow .12s ease',
                  transform: isActive ? 'translateY(-1px)' : 'none',
                }}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div style={{ margin: '12px 0 6px', display: 'flex', justifyContent: 'center' }} aria-hidden="true">
          <div className="bob"><Molie size={68} /></div>
        </div>

        <div style={{ borderTop: '2px dashed #E4D5C0', paddingTop: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, padding: '0 4px' }}>
            <div style={{ width: 38, height: 38, borderRadius: 12, background: '#F3E9DA', color: '#7A5A30', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <User size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#4A2C00', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{profile?.full_name || 'Siswa'}</div>
              <div style={{ fontSize: 12, color: '#7A5A30' }}>Siswa</div>
            </div>
          </div>
          <button onClick={() => { sound.back(); signOut() }} className="btn-ghost" style={{ width: '100%', justifyContent: 'flex-start', color: '#A6503C', fontWeight: 700 }}>
            <LogOut size={18} /> Keluar
          </button>
        </div>
      </aside>

      <main style={{ flex: 1, minWidth: 0 }}>
        <div style={{ padding: '20px 26px', borderBottom: '3px solid #E4D5C0', background: 'rgba(255,255,255,0.78)', backdropFilter: 'blur(10px)', position: 'sticky', top: 0, zIndex: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <div>
              <p className="label-pill" style={{ margin: '0 0 8px 0', fontSize: 12 }}>Ruang Belajar Siswa</p>
              <h1 style={{ margin: 0, fontSize: 30, color: '#4A2C00', fontFamily: 'Fredoka, sans-serif', lineHeight: 1.15 }}>{activeItem?.label}</h1>
              <p style={{ margin: '6px 0 0 0', color: '#7A5A30', fontSize: 15, fontWeight: 600 }}>{activeItem?.desc}</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => { sound.click(); setOpenKelas(true) }}
                style={{ padding: '10px 14px', fontSize: 14, maxWidth: 280 }}
                title={classInfo ? `Kode kelas: ${classInfo.class_code}` : 'Klik untuk bergabung ke kelas'}
                aria-label="Kelola kelas saya"
              >
                <School size={18} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {classLoading ? 'Memuat kelas...' : classInfo ? classInfo.class_name : 'Belum ada kelas'}
                </span>
              </button>
              <div className="siswa-mobile-user" style={{ display: 'none', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 14, color: '#5B4326', fontWeight: 700 }}>{profile?.full_name || 'Siswa'}</span>
                <button onClick={() => { sound.back(); signOut() }} className="btn-secondary" style={{ color: '#A6503C', padding: '8px 12px', fontSize: 14 }}><LogOut size={18} /> Keluar</button>
              </div>
            </div>
          </div>
        </div>

        <div className="siswa-mobile-nav" style={{ display: 'none', padding: '12px 14px', background: '#FFF8ED', borderBottom: '3px solid #E4D5C0', overflowX: 'auto', gap: 8 }}>
          {MENU.map((item) => {
            const Icon = item.icon
            const isActive = active === item.id
            return (
              <button
                key={item.id}
                onClick={() => pindahMenu(item.id)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 14px',
                  borderRadius: 14, border: 'none',
                  background: isActive ? '#9B5DE5' : '#FFFFFF',
                  color: isActive ? '#fff' : '#5B4326',
                  fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap', cursor: 'pointer', minHeight: 44,
                  fontFamily: 'Fredoka, sans-serif',
                  boxShadow: isActive ? '0 4px 0 #7A3FC4' : '0 4px 0 #E9DCC9',
                }}
              >
                <Icon size={16} /> {item.label}
              </button>
            )
          })}
        </div>

        <div style={{ padding: '24px 26px 40px' }}>
          <div key={active} className="animate-in">{renderContent()}</div>
        </div>
      </main>

      <KelolaKelasSiswa
        open={openKelas}
        onClose={() => setOpenKelas(false)}
        profile={profile}
        classInfo={classInfo}
        refreshProfile={refreshProfile}
      />

      <style>{`
        @media (max-width: 980px) {
          .siswa-sidebar { display: none !important; }
          .siswa-mobile-nav { display: flex !important; }
          .siswa-mobile-user { display: flex !important; }
        }
      `}</style>
    </div>
  )
}

function KelolaKelasSiswa({ open, onClose, profile, classInfo, refreshProfile }) {
  const [kode, setKode] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  useEffect(() => {
    if (!open) return
    setKode('')
    setError('')
    setInfo('')
    setSubmitting(false)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const gabungKelas = async (e) => {
    e.preventDefault()
    if (!profile?.id) {
      setError('Sesi pengguna tidak ditemukan. Silakan masuk lagi.')
      return
    }
    const kodeBersih = kode.trim().toUpperCase()
    if (!kodeBersih) {
      setError('Masukkan kode kelas dari guru.')
      return
    }

    setSubmitting(true)
    setError('')
    setInfo('')

    const { data: kelas, error: cariError } = await supabase
      .from('classes')
      .select('id, class_name, class_code')
      .eq('class_code', kodeBersih)
      .maybeSingle()

    if (cariError) {
      setSubmitting(false)
      setError('Gagal memeriksa kode kelas. Coba lagi.')
      console.error(cariError.message)
      return
    }
    if (!kelas) {
      setSubmitting(false)
      setError('Kode kelas tidak ditemukan. Periksa kembali kode dari guru.')
      sound.error()
      return
    }
    if (kelas.id === profile.class_id) {
      setSubmitting(false)
      setInfo(`Kamu sudah berada di ${kelas.class_name}.`)
      return
    }

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ class_id: kelas.id })
      .eq('id', profile.id)

    setSubmitting(false)
    if (updateError) {
      setError('Gagal memindahkan kelas. Coba lagi.')
      console.error(updateError.message)
      sound.error()
      return
    }

    await refreshProfile()
    setKode('')
    setInfo(`Berhasil ${classInfo ? 'pindah' : 'bergabung'} ke ${kelas.class_name}.`)
    sound.success()
  }

  const keluarKelas = async () => {
    if (!profile?.id || !classInfo) return
    const yakin = window.confirm(`Keluar dari ${classInfo.class_name}? Akun dan nilaimu tetap aman. Kamu bisa bergabung lagi dengan kode kelas.`)
    if (!yakin) return

    setSubmitting(true)
    setError('')
    setInfo('')

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ class_id: null })
      .eq('id', profile.id)

    setSubmitting(false)
    if (updateError) {
      setError('Gagal keluar dari kelas. Coba lagi.')
      console.error(updateError.message)
      sound.error()
      return
    }

    await refreshProfile()
    setInfo('Kamu sudah keluar dari kelas.')
    sound.back()
  }

  return (
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(74,44,0,.48)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      onClick={onClose}
    >
      <div
        className="card-surface"
        role="dialog"
        aria-modal="true"
        aria-labelledby="judul-kelas-siswa"
        onClick={(e) => e.stopPropagation()}
        style={{ width: '100%', maxWidth: 500, padding: 24, position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          style={{ position: 'absolute', top: 12, right: 12, width: 40, height: 40, borderRadius: 12, border: '2px solid #E4D5C0', background: '#FFF8ED', color: '#7A5A30', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <X size={20} />
        </button>

        <p className="label-pill" style={{ marginBottom: 10, fontSize: 12 }}>
          <School size={14} /> Kelas Saya
        </p>
        <h2 id="judul-kelas-siswa" style={{ margin: '0 0 8px 0', fontSize: 28, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', paddingRight: 44 }}>
          {classInfo ? classInfo.class_name : 'Belum ada kelas'}
        </h2>

        {classInfo ? (
          <p style={{ margin: '0 0 12px 0', color: '#7A5A30', fontSize: 14 }}>
            Kode kelas: <code style={{ background: '#FFF8ED', padding: '4px 8px', borderRadius: 6, fontWeight: 700 }}>{classInfo.class_code}</code>
          </p>
        ) : (
          <p style={{ margin: '0 0 12px 0', color: '#7A5A30', lineHeight: 1.8 }}>
            Kamu belum bergabung ke kelas mana pun. Minta kode kelas dari guru, lalu masukkan di bawah.
          </p>
        )}

        <p style={{ margin: '0 0 14px 0', color: '#7A5A30', lineHeight: 1.8, fontSize: 14 }}>
          Pindah kelas tidak menghapus akun, nilai, atau riwayat belajarmu. Cukup masukkan kode kelas baru dari guru.
        </p>

        <form onSubmit={gabungKelas} style={{ display: 'grid', gap: 10 }}>
          <div>
            <label htmlFor="kodeKelasSiswa" style={{ display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 15 }}>
              Kode kelas baru
            </label>
            <input
              id="kodeKelasSiswa"
              className="input-field"
              value={kode}
              onChange={(e) => setKode(e.target.value.toUpperCase())}
              placeholder="Contoh: VAB123"
              autoComplete="off"
              disabled={submitting}
            />
          </div>
          <button className="btn-primary" type="submit" disabled={submitting || !kode.trim()} style={{ justifyContent: 'center' }}>
            <ArrowRightLeft size={18} /> {submitting ? 'Memproses...' : classInfo ? 'Pindah Kelas' : 'Gabung Kelas'}
          </button>
        </form>

        {error && <div className="notice-error" style={{ marginTop: 12 }}>{error}</div>}
        {info && <div className="notice-success" style={{ marginTop: 12 }}>{info}</div>}

        {classInfo && (
          <>
            <div style={{ borderTop: '2px dashed #E4D5C0', margin: '18px 0 14px' }} />
            <button
              type="button"
              className="btn-ghost"
              onClick={keluarKelas}
              disabled={submitting}
              style={{ color: '#A6503C', fontWeight: 700, paddingLeft: 0 }}
            >
              <DoorOpen size={18} /> Keluar dari kelas
            </button>
          </>
        )}
      </div>
    </div>
  )
}

const LUMI_VIDEO_URL = 'https://app.lumi.education/run/AqqJvd'
const LUMI_VIDEO_EMBED = 'https://app.lumi.education/api/v1/run/AqqJvd/embed?type=run'

function VideoPembelajaran() {
  useEffect(() => {
    sound.pauseMusic('video')
    return () => sound.resumeMusic('video')
  }, [])

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="card-surface" style={{ padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: 14 }}>
          <div>
            <p className="label-pill" style={{ marginBottom: 10, fontSize: 12 }}>
              <PlayCircle size={14} /> Video Interaktif
            </p>
            <h2 style={{ margin: '0 0 8px 0', fontSize: 24, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Video Interaktif Pembelajaran</h2>
            <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.8, maxWidth: 680 }}>
              Tonton video dan jawab pertanyaan yang muncul di dalam pemutar. Pertanyaan itu membantumu memahami pergerakan material di dalam mantel bumi dan pengaruhnya terhadap lempeng bumi.
            </p>
          </div>
          <a
            href={LUMI_VIDEO_URL}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary"
            style={{ padding: '10px 14px', textDecoration: 'none', fontSize: 13 }}
            onClick={() => sound.back()}
          >
            <ExternalLink size={15} /> Buka di tab baru
          </a>
        </div>

        <div style={{ marginBottom: 14, padding: '12px 16px', borderRadius: 16, background: '#F3FAF7', border: '2px solid #CFEBDD', color: '#2F7A6A', fontSize: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
          <MousePointerClick size={18} style={{ flexShrink: 0 }} />
          <span>Video ini interaktif. Tekan tombol play, lalu jawab pertanyaan Benar atau Salah saat muncul di layar.</span>
        </div>

        <div style={{ borderRadius: 20, overflow: 'hidden', background: '#1F2A33', aspectRatio: '16 / 9', border: '3px solid #E4D5C0' }}>
          <iframe
            src={LUMI_VIDEO_EMBED}
            title="Video interaktif pembelajaran struktur lapisan bumi"
            style={{ width: '100%', height: '100%', border: 0 }}
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        </div>
        <p style={{ margin: '12px 0 0 0', fontSize: 13, color: '#8A6A3E', lineHeight: 1.6 }}>
          Jika video tidak tampil di halaman ini, gunakan tombol "Buka di tab baru".
        </p>
      </div>

      <div className="card-cream" style={{ padding: 22 }}>
        <h3 style={{ margin: '0 0 10px 0', fontSize: 21, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Panduan pengamatan</h3>
        <p style={{ margin: '0 0 10px 0', color: '#7A5A30', lineHeight: 1.8 }}>
          Saat menonton, coba jawab pertanyaan berikut:
        </p>
        <ul style={{ margin: 0, paddingLeft: 20, color: '#5B4326', lineHeight: 1.9 }}>
          <li>Apa yang terjadi pada material panas di dalam mantel bumi?</li>
          <li>Bagaimana pergerakan material mantel memengaruhi lempeng bumi di atasnya?</li>
          <li>Mengapa pergerakan lempeng bumi dapat menyebabkan perubahan pada permukaan bumi?</li>
        </ul>
      </div>
    </div>
  )
}
