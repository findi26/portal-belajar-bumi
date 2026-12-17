import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Image, Layers, PlayCircle, FlaskConical, Gamepad2, LogIn, UserPlus, ArrowRight, Menu, X, Compass, Target, ListChecks } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import AuthGuardModal from '../components/AuthGuardModal'
import Molie from '../components/Molie'
import { sound } from '../lib/sound'

const NAV_ITEMS = [
  { label: 'Beranda', href: '#beranda' },
  { label: 'Tujuan Belajar', href: '#tujuan' },
  { label: 'Media Belajar', href: '#media' },
  { label: 'Cuplikan Video', href: '#video' },
]

const MEDIA_PREVIEW = [
  {
    key: 'scrapbook',
    title: 'Scrapbook Digital',
    desc: 'Lihat susunan 4 lapisan bumi lewat halaman bergambar yang singkat dan mudah dipahami.',
    icon: BookOpen,
    tone: '#EAF6FF',
    accent: '#2E6F9E',
  },
  {
    key: 'poster',
    title: 'Poster Interaktif',
    desc: 'Sentuh titik pada penampang bumi untuk mengetahui ketebalan, suhu, dan bahan penyusunnya.',
    icon: Image,
    tone: '#E9F9F0',
    accent: '#2F7A57',
  },
  {
    key: 'simulasi',
    title: 'Misi Inti Bumi',
    desc: 'Turun bersama Molie dari kerak bumi sampai inti, sambil menyimak cerita tiap lapisan.',
    icon: Layers,
    tone: '#FFF6DC',
    accent: '#9A6A1A',
  },
]

const LANGKAH_BELAJAR = [
  'Baca tujuan belajar agar kamu tahu apa yang akan dipelajari.',
  'Jelajahi scrapbook dan poster untuk mengenal tiap lapisan bumi.',
  'Tonton video untuk memahami pergerakan material di dalam mantel.',
  'Coba simulasi, mainkan game, lalu kerjakan bank soal untuk menguji pemahamanmu.',
]

export default function LandingPage() {
  const { isAuthenticated, profile, signOut } = useAuth()
  const [showGuard, setShowGuard] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const previewRef = useRef(null)
  const cuplikanPauseMusikRef = useRef(false)

  // Putar cuplikan otomatis saat halaman dibuka. Browser hanya mengizinkan
  // autoplay bila video dalam keadaan mute, jadi suara dinyalakan lewat tombol pemutar.
  useEffect(() => {
    const video = previewRef.current
    if (video) video.play().catch(() => {})
    return () => {
      if (cuplikanPauseMusikRef.current) {
        cuplikanPauseMusikRef.current = false
        sound.resumeMusic('cuplikan')
      }
    }
  }, [])

  const sinkronMusikCuplikan = (e) => {
    const video = e.currentTarget
    const berbunyi = !video.paused && !video.muted && video.volume > 0
    if (berbunyi && !cuplikanPauseMusikRef.current) {
      cuplikanPauseMusikRef.current = true
      sound.pauseMusic('cuplikan')
    } else if (!berbunyi && cuplikanPauseMusikRef.current) {
      cuplikanPauseMusikRef.current = false
      sound.resumeMusic('cuplikan')
    }
  }

  const guardedAction = (e) => {
    if (!isAuthenticated) {
      e.preventDefault()
      e.stopPropagation()
      setShowGuard(true)
    }
  }

  const dashboardLink = profile?.role === 'guru' ? '/guru' : '/siswa'

  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      <div className="sky-deco" aria-hidden="true">
        <div className="cloud c1" />
        <div className="cloud c2" />
        <div className="cloud c3" />
      </div>
      <AuthGuardModal open={showGuard} onClose={() => setShowGuard(false)} />

      {/* Navbar */}
      <header style={{ position: 'sticky', top: 0, zIndex: 40, background: 'rgba(255, 255, 255, 0.75)', borderBottom: '2px solid rgba(255,255,255,0.6)', backdropFilter: 'blur(14px)' }}>
        <div className="container-page" style={{ minHeight: 72, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <a href="#beranda" style={{ display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none' }}>
            <div style={{ width: 46, height: 46, borderRadius: 16, background: 'linear-gradient(180deg, #B07EF0 0%, #9B5DE5 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 0 #7A3FC4' }}>
              <Compass size={22} />
            </div>
            <div>
              <div style={{ fontFamily: 'Fredoka, sans-serif', fontSize: 20, color: '#4A2C00', lineHeight: 1.1 }}>Kelas Digital</div>
              <div style={{ fontSize: 12, color: '#8A6A3E' }}>Petualangan Bawah Tanah Bumi</div>
            </div>
          </a>

          <nav aria-label="Navigasi utama" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="nav-desktop" style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              {NAV_ITEMS.map((item) => (
                <a key={item.href} href={item.href} className="btn-ghost" style={{ textDecoration: 'none', color: '#5B4326', fontSize: 14 }}>
                  {item.label}
                </a>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 8 }}>
              {isAuthenticated ? (
                <>
                  <Link to={dashboardLink} className="btn-primary" style={{ textDecoration: 'none', padding: '10px 18px', fontSize: 14 }}>
                    Buka Dashboard
                  </Link>
                  <button onClick={signOut} className="btn-ghost" style={{ fontSize: 14, color: '#7A5A30' }}>Keluar</button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn-ghost" style={{ textDecoration: 'none', fontSize: 14 }}>
                    <LogIn size={16} /> Masuk
                  </Link>
                  <Link to="/register" className="btn-primary" style={{ textDecoration: 'none', padding: '10px 18px', fontSize: 14 }}>
                    <UserPlus size={16} /> Daftar
                  </Link>
                </>
              )}
              <button
                className="nav-mobile-toggle btn-ghost"
                aria-label="Buka menu"
                aria-expanded={mobileNavOpen}
                onClick={() => setMobileNavOpen((v) => !v)}
                style={{ display: 'none', padding: 10, minWidth: 44, minHeight: 44, justifyContent: 'center' }}
              >
                {mobileNavOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </nav>
        </div>

        {mobileNavOpen && (
          <div className="nav-mobile-panel" style={{ borderTop: '2px solid #E4D5C0', background: '#FFF8ED', padding: '12px 20px 16px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {NAV_ITEMS.map((item) => (
                <a key={item.href} href={item.href} onClick={() => setMobileNavOpen(false)} style={{ padding: '12px 4px', color: '#5B4326', fontWeight: 700, textDecoration: 'none' }}>
                  {item.label}
                </a>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section id="beranda" style={{ padding: '56px 0 40px', background: 'transparent' }}>
        <div className="container-page" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 0.9fr)', gap: 40, alignItems: 'center' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 10 }}>
              <div className="bob"><Molie size={92} /></div>
              <p className="label-pill" style={{ margin: 0 }}>
                <Compass size={14} /> IPAS Kelas V SD, Semester Genap
              </p>
            </div>
            <h1 style={{ fontSize: 'clamp(36px, 5.5vw, 58px)', lineHeight: 1.1, margin: '0 0 18px 0', color: '#FFFFFF', fontFamily: 'Fredoka, sans-serif', fontWeight: 700, textShadow: '0 3px 0 #5B3A99, 0 8px 18px rgba(0,0,0,0.18)' }}>
              Halo Selamat Datang di Kelas Digital Petualangan Bawah Tanah Bumi
            </h1>
            <p style={{ fontSize: 19, color: '#3C2A12', fontWeight: 600, lineHeight: 1.85, margin: '0 0 28px 0', maxWidth: 620 }}>
              Ayo jadi penjelajah bumi. Belajar lewat gambar, video, simulasi, dan game yang seru dengan cara yang mudah dipahami.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              {isAuthenticated ? (
                <Link to={dashboardLink} className="btn-primary" style={{ textDecoration: 'none' }}>
                  Lanjut ke Dashboard <ArrowRight size={18} />
                </Link>
              ) : (
                <button className="btn-primary" onClick={guardedAction}>
                  Mulai Belajar <ArrowRight size={18} />
                </button>
              )}
              <a href="#tujuan" className="btn-secondary" style={{ textDecoration: 'none' }}>
                Lihat Tujuan Belajar
              </a>
            </div>
            <p style={{ marginTop: 18, fontSize: 14, color: '#5B4326', fontWeight: 600 }}>
              Topik: Struktur Lapisan Bumi (Kerak, Mantel, Inti Luar, Inti Dalam)
            </p>
          </div>

          <div className="card-surface" style={{ padding: 18, background: '#FFFFFF' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
              <div>
                <p style={{ margin: 0, fontWeight: 700, color: '#4A2C00', fontSize: 17 }}>Cuplikan petualangan</p>
                <p style={{ margin: '4px 0 0 0', fontSize: 13, color: '#7A5A30' }}>Lihat sekilas animasi pergerakan di dalam bumi</p>
              </div>
              <span className="chip" style={{ fontSize: 12, padding: '6px 12px' }}>Pratinjau otomatis</span>
            </div>
            <div style={{ borderRadius: 14, overflow: 'hidden', background: '#1F2A33', aspectRatio: '16 / 9', position: 'relative' }}>
              <video
                ref={previewRef}
                autoPlay
                muted
                loop
                playsInline
                controls
                preload="auto"
                onPlay={sinkronMusikCuplikan}
                onPause={sinkronMusikCuplikan}
                onVolumeChange={sinkronMusikCuplikan}
                onEnded={sinkronMusikCuplikan}
                style={{ width: '100%', height: '100%', display: 'block', background: '#1F2A33' }}
              >
                <source src={`${import.meta.env.BASE_URL}assets/video/spoiler-bumi.mp4`} type="video/mp4" />
                Browser kamu tidak mendukung pemutar video.
              </video>
            </div>
            <p style={{ margin: '12px 0 0 0', fontSize: 13, color: '#8A6A3E', lineHeight: 1.6 }}>
              Cuplikan berjalan otomatis tanpa suara. Nyalakan suara lewat tombol di pemutar. Video pembelajaran lengkap versi interaktif bisa dibuka setelah masuk ke akun.
            </p>
          </div>
        </div>
      </section>

      {/* Tujuan & Petunjuk */}
      <section id="tujuan" style={{ padding: '56px 0', background: 'rgba(255,248,237,0.82)', borderTop: '2px solid #E4D5C0', borderBottom: '2px solid #E4D5C0' }}>
        <div className="container-page">
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 32 }}>
            <div>
              <p className="label-pill" style={{ marginBottom: 14, background: '#F3FAF7', color: '#2F7A6A' }}>
                <Target size={14} /> Tujuan pembelajaran
              </p>
              <h2 className="section-title">Apa yang akan kamu pelajari</h2>
              <p className="section-lead" style={{ marginBottom: 20 }}>
                Setelah belajar di kelas digital ini, kamu diharapkan dapat:
              </p>
              <ul style={{ margin: 0, paddingLeft: 20, color: '#5B4326', lineHeight: 1.9, fontSize: 16 }}>
                <li>Menyebutkan susunan lapisan bumi dari luar ke dalam.</li>
                <li>Menjelaskan ciri tiap lapisan bumi, seperti ketebalan, suhu, dan bahan penyusunnya.</li>
                <li>Memahami hubungan pergerakan material mantel dengan pergerakan lempeng bumi.</li>
                <li>Mengurutkan lapisan bumi dengan benar melalui simulasi.</li>
              </ul>
            </div>
            <div className="card-cream" style={{ padding: 28 }}>
              <p className="label-pill" style={{ marginBottom: 14, background: '#FFF8E8', color: '#9A6A1A' }}>
                <ListChecks size={14} /> Petunjuk belajar
              </p>
              <h3 style={{ margin: '0 0 14px 0', fontSize: 24, color: '#4A2C00', fontFamily: 'Fredoka, sans-serif' }}>Langkah belajarmu</h3>
              <ol style={{ margin: 0, paddingLeft: 20, color: '#5B4326', lineHeight: 1.9, fontSize: 16 }}>
                {LANGKAH_BELAJAR.map((step, i) => (
                  <li key={i} style={{ marginBottom: 8 }}>{step}</li>
                ))}
              </ol>
              <p style={{ margin: '18px 0 0 0', fontSize: 14, color: '#8A6A3E', lineHeight: 1.7 }}>
                Catatan untuk guru: media dan aktivitas di halaman ini mengikuti pemetaan TPACK untuk topik Struktur Lapisan Bumi.
              </p>
            </div>
          </div>
        </div>
      </section>
      {/* Media Preview */}
      <section id="media" style={{ padding: '56px 0', background: 'transparent' }}>
        <div className="container-page">
          <p className="label-pill" style={{ marginBottom: 14 }}>
            <BookOpen size={14} /> Media belajar
          </p>
          <h2 className="section-title">Belajar dengan cara yang lebih mudah dipahami</h2>
          <p className="section-lead" style={{ marginBottom: 28 }}>
            Pilih media belajar yang ingin kamu jelajahi. Semua media ini akan membantumu mengenal isi bumi langkah demi langkah.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 20 }}>
            {MEDIA_PREVIEW.map((item) => {
              const Icon = item.icon
              const card = (
                <div className="card-surface" style={{ padding: 24, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', background: '#FFFFFF' }}>
                  <div style={{ width: 52, height: 52, borderRadius: 14, background: item.tone, color: item.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                    <Icon size={26} />
                  </div>
                  <h3 style={{ margin: '0 0 8px 0', fontSize: 22, color: '#4A2C00', fontFamily: 'Fredoka, sans-serif' }}>{item.title}</h3>
                  <p style={{ margin: '0 0 18px 0', color: '#7A5A30', lineHeight: 1.75, fontSize: 15, flexGrow: 1 }}>{item.desc}</p>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#7A3FC4', fontWeight: 700, fontSize: 14 }}>
                    Lihat pratinjau <ArrowRight size={16} />
                  </span>
                </div>
              )

              return isAuthenticated ? (
                <Link key={item.key} to={dashboardLink} style={{ textDecoration: 'none', color: 'inherit' }}>
                  {card}
                </Link>
              ) : (
                <button key={item.key} onClick={guardedAction} style={{ textAlign: 'left', padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}>
                  {card}
                </button>
              )
            })}
          </div>

          <div style={{ marginTop: 24, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 20 }}>
            <div className="card-surface" style={{ padding: 22, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
              <div style={{ width: 48, height: 48, borderRadius: 15, background: '#F6EFFF', color: '#7A3FC4', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 0 #E5D6F7' }}>
                <Gamepad2 size={24} />
              </div>
              <div>
                <h3 style={{ margin: '0 0 6px 0', fontSize: 20, color: '#4A2C00', fontFamily: 'Fredoka, sans-serif' }}>Game Petualangan Bumi</h3>
                <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.75, fontSize: 15 }}>Jawab pertanyaan di dalam permainan dan kumpulkan skor. Soal diambil langsung dari bank soal guru.</p>
              </div>
            </div>
            <div className="card-surface" style={{ padding: 22, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
              <div style={{ width: 48, height: 48, borderRadius: 15, background: '#FFF0EE', color: '#C03227', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 0 #F5D2CD' }}>
                <FlaskConical size={24} />
              </div>
              <div>
                <h3 style={{ margin: '0 0 6px 0', fontSize: 20, color: '#4A2C00', fontFamily: 'Fredoka, sans-serif' }}>Bank Soal Evaluasi</h3>
                <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.75, fontSize: 15 }}>Latihan soal mandiri dengan pembahasan, supaya kamu tahu alasan jawaban yang benar.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Video Section */}
      <section id="video" style={{ padding: '56px 0', background: 'rgba(255,255,255,0.85)', borderTop: '2px solid #E4D5C0' }}>
        <div className="container-page" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 1.1fr)', gap: 32, alignItems: 'center' }}>
          <div>
            <p className="label-pill" style={{ marginBottom: 14, background: '#FDF3F2', color: '#B85C5C' }}>
              <PlayCircle size={14} /> Cuplikan video
            </p>
            <h2 className="section-title">Lihat bagaimana lapisan bumi bergerak</h2>
            <p className="section-lead" style={{ marginBottom: 18 }}>
              Video ini membantu kamu membayangkan pergerakan material di dalam mantel dan hubungannya dengan pergerakan lempeng bumi.
            </p>
            <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.8, fontSize: 15 }}>
              Setelah masuk ke akun, kamu bisa membuka video pembelajaran interaktif lengkap dengan pertanyaan Benar/Salah di sepanjang video.
            </p>
            {!isAuthenticated && (
              <button className="btn-primary" onClick={guardedAction} style={{ marginTop: 22 }}>
                Buka video lengkap
              </button>
            )}
          </div>
          <div className="card-surface" style={{ padding: 14 }}>
            <div style={{ borderRadius: 14, overflow: 'hidden', background: '#1F2A33', aspectRatio: '16 / 9' }}>
              <video
                controls
                preload="metadata"
                playsInline
                onPlay={sinkronMusikCuplikan}
                onPause={sinkronMusikCuplikan}
                onVolumeChange={sinkronMusikCuplikan}
                onEnded={sinkronMusikCuplikan}
                style={{ width: '100%', height: '100%', display: 'block', background: '#1F2A33' }}
              >
                <source src={`${import.meta.env.BASE_URL}assets/video/spoiler-bumi.mp4`} type="video/mp4" />
                Browser kamu tidak mendukung pemutar video.
              </video>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ padding: '36px 0 40px', background: '#FFF8ED', borderTop: '2px solid #E4D5C0' }}>
        <div className="container-page" style={{ display: 'flex', justifyContent: 'space-between', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div style={{ maxWidth: 520 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div style={{ width: 38, height: 38, borderRadius: 12, background: 'linear-gradient(180deg, #B07EF0 0%, #9B5DE5 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 0 #7A3FC4' }}>
                <Compass size={18} />
              </div>
              <span style={{ fontFamily: 'Fredoka, sans-serif', fontSize: 18, color: '#4A2C00' }}>Kelas Digital Petualangan Bawah Tanah Bumi</span>
            </div>
            <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.8, fontSize: 14 }}>
              Media pembelajaran IPAS Kelas V SD tentang Struktur Lapisan Bumi. Dikembangkan untuk mendukung pembelajaran yang aktif, visual, dan menyenangkan.
            </p>
          </div>
          <div style={{ color: '#7A5A30', fontSize: 14, lineHeight: 1.8 }}>
            <p style={{ margin: '0 0 4px 0', fontWeight: 700, color: '#5B4326' }}>Pengembang</p>
            <p style={{ margin: 0 }}>Ni Putu Tresnya Findiani (2411031320)</p>
            <p style={{ margin: 0 }}>Universitas Pendidikan Ganesha, 2026</p>
          </div>
        </div>
      </footer>

      <style>{`
        @media (max-width: 900px) {
          .nav-desktop { display: none !important; }
          .nav-mobile-toggle { display: inline-flex !important; }
          #beranda .container-page,
          #tujuan .container-page > div,
          #video .container-page { grid-template-columns: 1fr !important; }
          #media .container-page > div[style*="grid-template-columns: repeat(3"] { grid-template-columns: 1fr !important; }
          #media .container-page > div[style*="grid-template-columns: repeat(2"] { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 640px) {
          .btn-primary, .btn-secondary { width: 100%; justify-content: center; }
        }
      `}</style>
    </div>
  )
}
