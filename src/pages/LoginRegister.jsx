import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Compass, LogIn, UserPlus, Eye, EyeOff, ArrowLeft, GraduationCap, Backpack } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { emailLoginDari } from '../lib/akunSiswa'
import { useAuth } from '../context/AuthContext'
import Molie from '../components/Molie'
import { sound } from '../lib/sound'

// Dua akun demo yang sengaja ditampilkan di halaman login agar dosen/penguji
// bisa langsung mencoba peran guru dan murid tanpa mengetik atau bolak-balik.
const DEMO_ACCOUNTS = [
  {
    id: 'guru',
    label: 'Akun Guru',
    email: 'dosen@portalbelajarbumi.id',
    sandi: 'DosenBumi2026!',
    peran: 'guru',
    warna: 'linear-gradient(180deg, #B07EF0 0%, #9B5DE5 100%)',
  },
  {
    id: 'siswa',
    label: 'Akun Murid',
    email: 'muriddosen@portalbelajarbumi.id',
    sandi: 'MuridDosen2026!',
    peran: 'siswa',
    warna: 'linear-gradient(180deg, #4FC3A1 0%, #2BAE8E 100%)',
  },
]

export default function LoginRegister({ mode = 'login' }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, profile, loading: authLoading } = useAuth()

  const tujuanSetelahMasuk = (peran) => {
    const dasar = peran === 'guru' ? '/guru' : '/siswa'
    const dari = location.state?.from
    if (typeof dari === 'string' && (dari === dasar || dari.startsWith(dasar + '?'))) return dari
    return dasar
  }

  const [isLogin, setIsLogin] = useState(mode === 'login')
  const [fullName, setFullName] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('siswa')
  const [classCode, setClassCode] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [demoLoading, setDemoLoading] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [infoMsg, setInfoMsg] = useState('')

  const masukAkunDemo = async (akun) => {
    if (submitting || demoLoading) return
    setErrorMsg('')
    setInfoMsg('')
    setDemoLoading(akun.id)
    sound.click()
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: akun.email, password: akun.sandi })
      if (error) throw error

      const { data: prof } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single()

      const meta = data.user?.user_metadata || {}
      const peran = prof?.role === 'guru' || prof?.role === 'siswa'
        ? prof.role
        : (meta.role === 'guru' ? 'guru' : 'siswa')

      sound.success()
      navigate(tujuanSetelahMasuk(peran), { replace: true })
    } catch (err) {
      sound.error()
      const msg = err?.message || 'Gagal masuk dengan akun demo. Coba lagi sebentar.'
      if (msg.toLowerCase().includes('invalid login credentials')) {
        setErrorMsg('Akun demo gagal masuk: email atau kata sandi tidak cocok. Coba isi form manual atau hubungi guru.')
      } else if (msg.toLowerCase().includes('email not confirmed')) {
        setErrorMsg('Akun demo belum aktif. Hubungi guru atau admin untuk mengaktifkannya.')
      } else {
        setErrorMsg(msg)
      }
    } finally {
      setDemoLoading(null)
    }
  }

  useEffect(() => { setIsLogin(mode === 'login') }, [mode])

  useEffect(() => {
    if (!authLoading && isAuthenticated && profile) {
      navigate(tujuanSetelahMasuk(profile.role), { replace: true })
    }
  }, [authLoading, isAuthenticated, profile, navigate, location.state])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setInfoMsg('')
    setSubmitting(true)

    try {
      if (isLogin) {
        if (!identifier.trim()) throw new Error('Email atau username wajib diisi.')
        if (!password) throw new Error('Kata sandi wajib diisi.')
        // Siswa yang dibuat guru masuk memakai username. Email internal dibentuk dari username.
        const emailLogin = emailLoginDari(identifier)
        const { data, error } = await supabase.auth.signInWithPassword({ email: emailLogin, password })
        if (error) throw error

        // Ambil profil untuk menentukan arah dashboard
        const { data: prof, error: profError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single()

        if (profError || !prof) {
          // Fallback: jika profil belum ada (mis. konfirmasi email), buat dari metadata auth
          const meta = data.user?.user_metadata || {}
          const fallbackRole = meta.role === 'guru' ? 'guru' : 'siswa'
          await supabase.from('profiles').upsert({
            id: data.user.id,
            full_name: meta.full_name || data.user.email || 'Pengguna',
            role: fallbackRole,
            class_id: null,
          })
          sound.success()
          navigate(tujuanSetelahMasuk(fallbackRole), { replace: true })
          return
        }

        sound.success()
        navigate(tujuanSetelahMasuk(prof?.role === 'guru' ? 'guru' : 'siswa'), { replace: true })
        return
      }

      // REGISTER
      if (!fullName.trim()) throw new Error('Nama lengkap wajib diisi.')
      if (!email.trim()) throw new Error('Email wajib diisi.')
      if (password.length < 6) throw new Error('Kata sandi minimal 6 karakter.')

      let classId = null
      if (role === 'siswa') {
        const code = classCode.trim().toUpperCase()
        if (!code) throw new Error('Kode kelas wajib diisi untuk siswa.')
        const { data: classRow, error: classError } = await supabase
          .from('classes')
          .select('id')
          .eq('class_code', code)
          .single()
        if (classError || !classRow) throw new Error('Kode kelas tidak ditemukan. Periksa kembali kode dari guru.')
        classId = classRow.id
      }

      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim(), role },
        },
      })
      if (signUpError) throw signUpError

      const user = signUpData.user
      if (!user) throw new Error('Pendaftaran gagal. Silakan coba lagi.')

      // Jika email confirmation aktif, session bisa null. Tetap coba simpan profil jika ada session.
      if (signUpData.session) {
        const { error: profileError } = await supabase.from('profiles').upsert({
          id: user.id,
          full_name: fullName.trim(),
          role,
          class_id: classId,
        })
        if (profileError) throw profileError

        sound.win()
        navigate(tujuanSetelahMasuk(role), { replace: true })
        return
      }

      // Tanpa session (konfirmasi email aktif)
      setInfoMsg('Pendaftaran berhasil. Silakan cek email kamu untuk konfirmasi, lalu masuk.')
      setIsLogin(true)
    } catch (err) {
      sound.error()
      const msg = err?.message || 'Terjadi kesalahan. Silakan coba lagi.'
      // Terjemahan pesan umum Supabase
      if (msg.toLowerCase().includes('invalid login credentials')) {
        setErrorMsg(isLogin ? 'Email/username atau kata sandi salah.' : 'Email atau kata sandi salah.')
      } else if (msg.toLowerCase().includes('user already registered')) {
        setErrorMsg('Email ini sudah terdaftar. Silakan masuk.')
      } else if (msg.toLowerCase().includes('email not confirmed')) {
        setErrorMsg('Email belum dikonfirmasi. Hubungi guru atau admin untuk mengaktifkan akunmu.')
      } else {
        setErrorMsg(msg)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', padding: '22px 18px 40px', position: 'relative' }}>
      <div className="sky-deco" aria-hidden="true">
        <div className="cloud c1" />
        <div className="cloud c2" />
        <div className="cloud c3" />
      </div>

      <div style={{ maxWidth: 980, margin: '0 auto', position: 'relative', zIndex: 1 }}>
        <Link
          to="/"
          onClick={() => sound.back()}
          className="btn-ghost"
          style={{ textDecoration: 'none', marginBottom: 22, gap: 8, paddingLeft: 0 }}
        >
          <ArrowLeft size={18} /> Kembali ke beranda
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <div style={{ width: 52, height: 52, borderRadius: 18, background: 'linear-gradient(180deg, #B07EF0 0%, #9B5DE5 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 0 #7A3FC4' }}>
            <Compass size={26} />
          </div>
          <div>
            <div style={{ fontFamily: 'Fredoka, sans-serif', fontSize: 21, color: '#fff', lineHeight: 1.15, textShadow: '0 3px 0 #5B3A99, 0 6px 14px rgba(0,0,0,0.16)' }}>Kelas Digital</div>
            <div style={{ fontSize: 13, color: '#3C2A12', fontWeight: 600 }}>Petualangan Bawah Tanah Bumi</div>
          </div>
        </div>

        <div className="login-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.05fr) minmax(0, 0.95fr)', gap: 26, alignItems: 'stretch' }}>
          <div className="card-surface" style={{ padding: 26 }}>
            <p className="label-pill" style={{ marginBottom: 14 }}>Akun belajar</p>
            <h1 style={{ margin: '0 0 10px 0', fontSize: 32, lineHeight: 1.2, color: '#4A2C00', fontFamily: 'Fredoka, sans-serif' }}>
              {isLogin ? 'Masuk ke akunmu' : 'Buat akun baru'}
            </h1>
            <p style={{ margin: '0 0 22px 0', color: '#7A5A30', lineHeight: 1.8, fontSize: 16 }}>
              {isLogin
                ? 'Masuk untuk melanjutkan petualangan belajarmu tentang lapisan bumi.'
                : 'Buat akun dulu supaya kamu bisa membuka materi, simulasi, game, dan menyimpan hasil belajarmu.'}
            </p>

            {isLogin && (
              <div className="demo-akun" aria-label="Akun demo siap pakai">
                <div className="demo-akun-head">
                  <span className="demo-akun-title">Akun demo siap pakai</span>
                  <span className="demo-akun-sub">Pilih peran, lalu klik Masuk. Tidak perlu mengetik.</span>
                </div>
                <div className="demo-akun-list">
                  {DEMO_ACCOUNTS.map((akun) => {
                    const Ikon = akun.peran === 'guru' ? GraduationCap : Backpack
                    const sedangMasuk = demoLoading === akun.id
                    const nonaktif = submitting || Boolean(demoLoading)
                    return (
                      <div key={akun.id} className="demo-akun-card">
                        <div className="demo-akun-icon" style={{ background: akun.warna }}>
                          <Ikon size={20} />
                        </div>
                        <div className="demo-akun-info">
                          <div className="demo-akun-role">{akun.label}</div>
                          <div className="demo-akun-cred">{akun.email}</div>
                          <div className="demo-akun-cred">Sandi: {akun.sandi}</div>
                        </div>
                        <button
                          type="button"
                          className="btn-primary demo-akun-btn"
                          onClick={() => masukAkunDemo(akun)}
                          disabled={nonaktif}
                          aria-label={`Masuk sebagai ${akun.label}`}
                        >
                          {sedangMasuk ? 'Memproses...' : (<><LogIn size={16} /> Masuk</>)}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {errorMsg && <div className="notice-error" style={{ marginBottom: 14 }}>{errorMsg}</div>}
            {infoMsg && <div className="notice-success" style={{ marginBottom: 14 }}>{infoMsg}</div>}

            <form onSubmit={handleSubmit}>
              {!isLogin && (
                <div style={{ marginBottom: 14 }}>
                  <label htmlFor="fullName" style={labelStyle}>Nama lengkap</label>
                  <input id="fullName" className="input-field" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Contoh: Ni Putu Tresnya Findiani" autoComplete="name" />
                </div>
              )}

              {isLogin ? (
                <div style={{ marginBottom: 14 }}>
                  <label htmlFor="identifier" style={labelStyle}>Email atau username</label>
                  <input
                    id="identifier"
                    type="text"
                    className="input-field"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="nama@email.com atau username siswa"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                  />
                  <p style={{ margin: '8px 0 0 0', fontSize: 13, color: '#7A5A30', lineHeight: 1.6 }}>
                    Siswa yang dibuatkan akun oleh guru cukup mengetik username dari guru.
                  </p>
                </div>
              ) : (
                <div style={{ marginBottom: 14 }}>
                  <label htmlFor="email" style={labelStyle}>Email</label>
                  <input id="email" type="email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" autoComplete="email" required />
                </div>
              )}

              <div style={{ marginBottom: 14 }}>
                <label htmlFor="password" style={labelStyle}>Kata sandi</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    className="input-field"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    required
                    style={{ paddingRight: 52 }}
                  />
                  <button
                    type="button"
                    onClick={() => { setShowPassword((v) => !v); sound.click() }}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#7A5A30', padding: 8, minWidth: 44, minHeight: 44 }}
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              {!isLogin && (
                <>
                  <div style={{ marginBottom: 14 }}>
                    <label style={{ ...labelStyle, marginBottom: 8 }}>Daftar sebagai</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      {[
                        { value: 'siswa', label: 'Siswa', desc: 'Belajar dan mengerjakan aktivitas' },
                        { value: 'guru', label: 'Guru', desc: 'Kelola kelas, soal, dan nilai' },
                      ].map((opt) => {
                        const active = role === opt.value
                        return (
                          <label
                            key={opt.value}
                            onClick={() => sound.click()}
                            style={{
                              border: active ? '3px solid #9B5DE5' : '2px solid #E4D5C0',
                              borderRadius: 18,
                              padding: 14,
                              cursor: 'pointer',
                              background: active ? '#F6EFFF' : '#FFF8ED',
                              display: 'block',
                              boxShadow: active ? '0 5px 0 #C9B4E8' : '0 5px 0 #EFE3D2',
                              transition: 'transform .12s ease, box-shadow .12s ease',
                            }}
                          >
                            <input
                              type="radio"
                              name="role"
                              value={opt.value}
                              checked={active}
                              onChange={() => setRole(opt.value)}
                              style={{ marginRight: 8, accentColor: '#9B5DE5' }}
                            />
                            <span style={{ fontWeight: 700, color: '#4A2C00', fontSize: 16 }}>{opt.label}</span>
                            <div style={{ fontSize: 13, color: '#7A5A30', marginTop: 4, marginLeft: 22, lineHeight: 1.5 }}>{opt.desc}</div>
                          </label>
                        )
                      })}
                    </div>
                  </div>

                  {role === 'siswa' && (
                    <div style={{ marginBottom: 14 }}>
                      <label htmlFor="classCode" style={labelStyle}>Kode kelas</label>
                      <input id="classCode" className="input-field" value={classCode} onChange={(e) => setClassCode(e.target.value.toUpperCase())} placeholder="Contoh: VAB123" autoComplete="off" />
                      <p style={{ margin: '8px 0 0 0', fontSize: 13, color: '#7A5A30' }}>Minta kode kelas dari guru.</p>
                    </div>
                  )}
                </>
              )}

              <button type="submit" className="btn-primary" disabled={submitting || Boolean(demoLoading)} style={{ width: '100%', justifyContent: 'center', marginTop: 10 }}>
                {submitting ? 'Memproses...' : (isLogin ? (<><LogIn size={18} /> Masuk</>) : (<><UserPlus size={18} /> Daftar</>))}
              </button>
            </form>

            <p style={{ marginTop: 18, fontSize: 15, color: '#7A5A30' }}>
              {isLogin ? (
                <>Belum punya akun?{' '}
                  <button className="btn-ghost" style={{ padding: 0, color: '#7A3FC4', textDecoration: 'underline', fontWeight: 700 }} onClick={() => { setIsLogin(false); setErrorMsg(''); setInfoMsg(''); sound.back() }}>Daftar di sini</button>
                </>
              ) : (
                <>Sudah punya akun?{' '}
                  <button className="btn-ghost" style={{ padding: 0, color: '#7A3FC4', textDecoration: 'underline', fontWeight: 700 }} onClick={() => { setIsLogin(true); setErrorMsg(''); setInfoMsg(''); sound.back() }}>Masuk</button>
                </>
              )}
            </p>
          </div>

          <div style={{ padding: '10px 0', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 16 }}>
            <div className="card-cream" style={{ padding: 26, position: 'relative', overflow: 'hidden' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                <div className="pop-in"><Molie size={74} /></div>
                <h2 style={{ margin: 0, fontSize: 24, color: '#4A2C00', fontFamily: 'Fredoka, sans-serif', lineHeight: 1.2 }}>Halo, aku Molie!</h2>
              </div>
              <p style={{ margin: '0 0 12px 0', color: '#7A5A30', lineHeight: 1.7, fontSize: 15 }}>
                Aku akan menemanimu menjelajah lapisan bumi. Sebelum mulai, perhatikan hal ini ya:
              </p>
              <ul style={{ margin: 0, paddingLeft: 20, color: '#5B4326', lineHeight: 1.85, fontSize: 15 }}>
                <li><strong>Siswa:</strong> masuk memakai username dan kata sandi dari guru. Kalau mendaftar sendiri, pakai kode kelas dari guru.</li>
                <li><strong>Guru:</strong> setelah masuk, buat kelas lalu bagikan kode kelas ke siswa, atau buatkan akun siswa di menu Kelas.</li>
                <li>Gunakan email aktif atau username yang mudah kamu ingat, beserta kata sandi yang kuat.</li>
                <li>Kalau gagal masuk, periksa lagi email/username, kata sandi, atau kode kelas.</li>
              </ul>
              <p style={{ margin: '14px 0 0 0', fontSize: 13, color: '#7A5A30', lineHeight: 1.7 }}>
                Data akun dipakai untuk menyimpan progres belajar dan nilai aktivitasmu.
              </p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .demo-akun {
          margin: 0 0 18px 0;
          padding: 14px;
          border-radius: 20px;
          border: 2px dashed #D9C3F5;
          background: #FBF6FF;
        }
        .demo-akun-head { display: flex; flex-direction: column; gap: 2px; margin-bottom: 10px; }
        .demo-akun-title { font-family: 'Fredoka', sans-serif; font-size: 17px; color: #4A2C00; line-height: 1.3; }
        .demo-akun-sub { font-size: 13px; color: #7A5A30; line-height: 1.5; }
        .demo-akun-list { display: flex; flex-direction: column; gap: 10px; }
        .demo-akun-card {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          background: #fff;
          border: 2px solid #EFE3D2;
          border-radius: 16px;
          padding: 10px 12px;
          box-shadow: 0 4px 0 #EFE3D2;
        }
        .demo-akun-icon {
          width: 38px;
          height: 38px;
          border-radius: 12px;
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 auto;
          box-shadow: 0 3px 0 rgba(0, 0, 0, 0.12);
        }
        .demo-akun-info { flex: 1 1 150px; min-width: 0; }
        .demo-akun-role { font-weight: 800; color: #4A2C00; font-size: 15px; line-height: 1.3; }
        .demo-akun-cred {
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
          font-size: 12.5px;
          color: #5B4326;
          line-height: 1.55;
          word-break: break-all;
        }
        .demo-akun-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          flex: 0 0 auto;
          min-height: 40px;
          padding: 9px 14px;
          font-size: 14px;
        }
        .demo-akun-btn:disabled { opacity: 0.65; cursor: wait; }
        @media (max-width: 480px) {
          .demo-akun-btn { width: 100%; }
        }
        @media (max-width: 900px) {
          .login-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  )
}

const labelStyle = { display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 15 }
