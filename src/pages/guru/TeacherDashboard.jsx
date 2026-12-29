import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Compass, LogOut, Users, BookOpen, Gamepad2, KeyRound, BarChart3, Activity,
  Plus, Pencil, Trash2, Download, RefreshCw, ListChecks, ClipboardList, Trophy, User,
  UserPlus, Eye, EyeOff,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import { sound } from '../../lib/sound'
import { unduhCsv, unduhExcel } from '../../lib/cbt'
import { normalisasiUsername, validasiAkunSiswa } from '../../lib/akunSiswa'
import Modal from '../../components/Modal'
import AnalitikBelajar from './AnalitikBelajar'
import QuestionManagement from '../../components/guru/QuestionManagement'
import CBTManagement from '../../components/guru/CBTManagement'
import CBTResults from '../../components/guru/CBTResults'
import ProfilGuru from '../../components/guru/ProfilGuru'

const TABS = [
  { id: 'kelas', label: 'Kelas', icon: Users },
  { id: 'bank', label: 'Bank Soal', icon: BookOpen },
  { id: 'soalCbt', label: 'Manajemen Soal CBT', icon: ListChecks },
  { id: 'ujianCbt', label: 'Manajemen Ujian CBT', icon: ClipboardList },
  { id: 'hasil', label: 'Hasil Ujian', icon: Trophy },
  { id: 'nilai', label: 'Rekap Nilai', icon: BarChart3 },
  { id: 'game', label: 'Soal Game', icon: Gamepad2 },
  { id: 'kunci', label: 'Kunci Jawaban', icon: KeyRound },
  { id: 'analitik', label: 'Learning Analytics', icon: Activity },
  { id: 'profil', label: 'Profil', icon: User },
]

const LABEL_KATEGORI = {
  bank_soal: 'Bank Soal',
  game_kuis: 'Soal Game',
  cbt: 'Soal CBT',
}

const SUB_TOPIKS = [
  'Susunan Lapisan Bumi',
  'Karakteristik Lapisan',
  'Pergerakan Mantel & Lempeng',
]

function makeCode(length = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < length; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

export default function TeacherDashboard() {
  const { profile, user, signOut } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const fiturUrl = searchParams.get('fitur')
  const [tab, setTab] = useState(() => (TABS.some((t) => t.id === fiturUrl) ? fiturUrl : 'kelas'))
  const [hasilAssessmentId, setHasilAssessmentId] = useState(null)

  useEffect(() => {
    if (fiturUrl && TABS.some((t) => t.id === fiturUrl)) setTab(fiturUrl)
  }, [fiturUrl])

  const tulisFitur = (id) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set('fitur', id)
      return next
    }, { replace: true })
  }

  const pindahTab = (id) => {
    if (id === tab) return
    sound.back()
    setHasilAssessmentId(null)
    setTab(id)
    tulisFitur(id)
  }

  const bukaHasilUjian = (assessmentId = null) => {
    sound.click()
    setHasilAssessmentId(assessmentId || null)
    setTab('hasil')
    tulisFitur('hasil')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div style={{ minHeight: '100vh' }}>
      <header style={{ background: 'rgba(255,248,237,0.92)', borderBottom: '3px solid #E4D5C0', padding: '13px 20px', position: 'sticky', top: 0, zIndex: 20, backdropFilter: 'blur(10px)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 46, height: 46, borderRadius: 16, background: 'linear-gradient(180deg, #B07EF0 0%, #9B5DE5 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 5px 0 #7A3FC4', flexShrink: 0 }}>
              <Compass size={22} />
            </div>
            <div>
              <div style={{ fontFamily: 'Fredoka, sans-serif', fontSize: 20, color: '#4A2C00', lineHeight: 1.15 }}>Dashboard Guru</div>
              <div style={{ fontSize: 12, color: '#7A5A30', fontWeight: 600 }}>Kelas Digital Petualangan Bawah Tanah Bumi</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span className="chip" style={{ fontSize: 13 }}>{profile?.full_name || 'Guru'}</span>
            <button className="btn-secondary" onClick={() => { sound.back(); signOut() }} style={{ color: '#A6503C', padding: '9px 14px', fontSize: 14 }}><LogOut size={18} /> Keluar</button>
          </div>
        </div>
      </header>

      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '20px 20px 44px' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 22 }}>
          {TABS.map((t) => {
            const Icon = t.icon
            const active = tab === t.id
            return (
              <button
                key={t.id}
                onClick={() => pindahTab(t.id)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 18px',
                  borderRadius: 16, border: 'none',
                  background: active ? 'linear-gradient(180deg, #B07EF0 0%, #9B5DE5 100%)' : '#FFFFFF',
                  color: active ? '#fff' : '#5B4326',
                  fontWeight: 700, cursor: 'pointer', minHeight: 48,
                  fontFamily: 'Fredoka, sans-serif', fontSize: 15,
                  boxShadow: active ? '0 5px 0 #7A3FC4, 0 8px 14px rgba(122,63,196,.22)' : '0 4px 0 #E9DCC9',
                  transition: 'transform .12s ease, box-shadow .12s ease',
                }}
              >
                <Icon size={18} /> {t.label}
              </button>
            )
          })}
        </div>

        <div key={tab === 'hasil' ? `hasil-${hasilAssessmentId || 'semua'}` : tab} className="animate-in">
          {tab === 'kelas' && <KelolaKelas teacherId={user?.id} />}
          {tab === 'bank' && (
            <QuestionManagement
              teacherId={user?.id}
              category="bank_soal"
              title="Pengelolaan Bank Soal"
              description="Kelola soal latihan pilihan ganda A-D untuk empat subtopik Struktur Lapisan Bumi. Siswa dapat berlatih mandiri tanpa batas waktu dan langsung melihat nilai serta pembahasan setelah selesai."
            />
          )}
          {tab === 'soalCbt' && (
            <QuestionManagement
              teacherId={user?.id}
              category="cbt"
              title="Manajemen Soal CBT"
              description="Kelola butir soal kategori CBT untuk ujian akhir. Setiap ujian CBT membutuhkan tepat 40 soal, yaitu 10 soal dari setiap subtopik. Soal kategori ini tidak dapat dibaca langsung oleh siswa."
            />
          )}
          {tab === 'ujianCbt' && (
            <CBTManagement
              teacherId={user?.id}
              onOpenResults={bukaHasilUjian}
              onGoToClass={() => pindahTab('kelas')}
            />
          )}
          {tab === 'hasil' && (
            <CBTResults
              teacherId={user?.id}
              initialAssessmentId={hasilAssessmentId}
            />
          )}
          {tab === 'nilai' && <RekapNilai teacherId={user?.id} />}
          {tab === 'game' && <KelolaSoal teacherId={user?.id} category="game_kuis" title="Pengelolaan Soal Game" />}
          {tab === 'kunci' && <KelolaKunci teacherId={user?.id} />}
          {tab === 'analitik' && <AnalitikBelajar teacherId={user?.id} />}
          {tab === 'profil' && <ProfilGuru />}
        </div>
      </div>
    </div>
  )
}

function KelolaKelas({ teacherId }) {
  const [classes, setClasses] = useState([])
  const [className, setClassName] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [selectedClass, setSelectedClass] = useState(null)
  const [students, setStudents] = useState([])
  const [editingClassId, setEditingClassId] = useState(null)

  const [akunOpen, setAkunOpen] = useState(false)
  const [akunForm, setAkunForm] = useState({ full_name: '', username: '', password: '', class_id: '', participant_no: '' })
  const [akunError, setAkunError] = useState('')
  const [akunSaving, setAkunSaving] = useState(false)
  const [akunShowPassword, setAkunShowPassword] = useState(false)

  const load = async () => {
    setLoading(true)
    setError('')
    const { data, error: err } = await supabase
      .from('classes')
      .select('id, class_name, class_code, created_at')
      .eq('teacher_id', teacherId)
      .order('created_at', { ascending: false })
    if (err) setError('Gagal memuat daftar kelas.')
    else setClasses(data || [])
    setLoading(false)
  }

  useEffect(() => { if (teacherId) load() }, [teacherId])

  const resetFormKelas = () => {
    setEditingClassId(null)
    setClassName('')
  }

  const simpanKelas = async (e) => {
    e.preventDefault()
    const namaKelas = className.trim()
    if (!namaKelas) return
    setSaving(true)
    setError('')
    setMsg('')

    if (editingClassId) {
      const { data, error: err } = await supabase
        .from('classes')
        .update({ class_name: namaKelas })
        .eq('id', editingClassId)
        .eq('teacher_id', teacherId)
        .select('id, class_name, class_code, created_at')
        .single()
      setSaving(false)
      if (err) {
        setError('Gagal memperbarui kelas. Silakan coba lagi.')
        console.error(err.message)
        return
      }
      setClasses((prev) => prev.map((cls) => (cls.id === data.id ? data : cls)))
      if (selectedClass?.id === data.id) setSelectedClass(data)
      resetFormKelas()
      setMsg('Nama kelas berhasil diperbarui.')
      return
    }

    // generate unique code (coba beberapa kali)
    let code = ''
    let created = null
    for (let i = 0; i < 5; i++) {
      code = makeCode(6)
      const { data, error: err } = await supabase
        .from('classes')
        .insert({ class_name: namaKelas, class_code: code, teacher_id: teacherId })
        .select('id, class_name, class_code, created_at')
        .single()
      if (!err) { created = data; break }
      if (err && !String(err.message).toLowerCase().includes('duplicate')) {
        setError('Gagal membuat kelas. Silakan coba lagi.')
        setSaving(false)
        return
      }
    }

    setSaving(false)
    if (!created) { setError('Gagal membuat kode kelas unik. Coba lagi.'); return }
    setClasses((prev) => [created, ...prev])
    setClassName('')
    setMsg(`Kelas berhasil dibuat. Kode kelas: ${created.class_code}`)
  }

  const mulaiEditKelas = (cls) => {
    setEditingClassId(cls.id)
    setClassName(cls.class_name || '')
    setError('')
    setMsg('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const hapusKelas = async (cls) => {
    const yakin = window.confirm(`Hapus kelas "${cls.class_name}"? Siswa tidak ikut terhapus, tetapi akan dilepas dari kelas ini.`)
    if (!yakin) return
    setError('')
    setMsg('')
    const { error: err } = await supabase
      .from('classes')
      .delete()
      .eq('id', cls.id)
      .eq('teacher_id', teacherId)
    if (err) {
      setError('Gagal menghapus kelas. Silakan coba lagi.')
      console.error(err.message)
      return
    }
    setClasses((prev) => prev.filter((item) => item.id !== cls.id))
    if (selectedClass?.id === cls.id) {
      setSelectedClass(null)
      setStudents([])
    }
    if (editingClassId === cls.id) resetFormKelas()
    setMsg(`Kelas "${cls.class_name}" berhasil dihapus.`)
  }

  const loadStudents = async (cls) => {
    setSelectedClass(cls)
    let { data, error: err } = await supabase
      .from('profiles')
      .select('id, full_name, username, participant_no, created_at')
      .eq('class_id', cls.id)
      .eq('role', 'siswa')
      .order('full_name', { ascending: true })
    // Sebelum migrasi 004 dijalankan, kolom username/participant_no belum ada.
    // Tetap tampilkan daftar siswa dengan kolom lama agar halaman tidak kosong.
    if (err && /username|participant_no|column/i.test(err.message || '')) {
      const ulang = await supabase
        .from('profiles')
        .select('id, full_name, created_at')
        .eq('class_id', cls.id)
        .eq('role', 'siswa')
        .order('full_name', { ascending: true })
      data = ulang.data
      err = ulang.error
    }
    if (err) setStudents([])
    else setStudents(data || [])
  }

  const bukaModalAkun = (cls = null) => {
    sound.click()
    setAkunForm({
      full_name: '',
      username: '',
      password: '',
      class_id: cls?.id || selectedClass?.id || classes[0]?.id || '',
      participant_no: '',
    })
    setAkunError('')
    setAkunShowPassword(false)
    setAkunOpen(true)
  }

  const tutupModalAkun = () => {
    if (akunSaving) return
    setAkunOpen(false)
    setAkunError('')
  }

  const ubahFieldAkun = (patch) => {
    setAkunForm((prev) => ({ ...prev, ...patch }))
    if (akunError) setAkunError('')
  }

  const simpanAkunSiswa = async (e) => {
    e.preventDefault()
    const galat = validasiAkunSiswa(akunForm)
    if (galat) {
      setAkunError(galat)
      sound.error()
      return
    }
    setAkunSaving(true)
    setAkunError('')
    setMsg('')
    const { data, error: err } = await supabase.rpc('guru_tambah_siswa', {
      p_full_name: akunForm.full_name.trim(),
      p_username: normalisasiUsername(akunForm.username),
      p_password: akunForm.password,
      p_class_id: akunForm.class_id,
      p_participant_no: akunForm.participant_no.trim() || null,
    })
    setAkunSaving(false)
    if (err) {
      console.error('Gagal menambah akun siswa:', err.message)
      const pesan = String(err.message || '')
      if (/could not find the function|schema cache|guru_tambah_siswa/i.test(pesan)) {
        setAkunError('Fitur tambah akun siswa belum aktif di database. Jalankan migrasi SQL 004 terlebih dahulu di Supabase.')
      } else if (/duplicate key|unique/i.test(pesan)) {
        setAkunError('Username sudah dipakai siswa lain. Gunakan username lain.')
      } else {
        setAkunError('Akun siswa gagal dibuat. Periksa koneksi lalu coba lagi.')
      }
      sound.error()
      return
    }
    if (!data?.ok) {
      setAkunError(data?.error || 'Akun siswa gagal dibuat.')
      sound.error()
      return
    }

    const kelasTujuan = classes.find((c) => c.id === akunForm.class_id) || null
    const namaBaru = data.profile?.full_name || akunForm.full_name.trim()
    const usernameBaru = data.profile?.username || normalisasiUsername(akunForm.username)
    setAkunOpen(false)
    setAkunForm({ full_name: '', username: '', password: '', class_id: '', participant_no: '' })
    setMsg(`Akun siswa ${namaBaru} berhasil dibuat dengan username ${usernameBaru}. Sampaikan username dan kata sandi kepada siswa untuk masuk.`)
    sound.win()
    if (kelasTujuan) await loadStudents(kelasTujuan)
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="card-surface" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: '0 0 8px 0', fontSize: 24, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Pengelolaan Kelas</h2>
            <p style={{ margin: 0, color: '#7A5A30' }}>Buat kelas baru, bagikan kode kelas, atau buatkan akun siswa yang bisa masuk memakai username.</p>
          </div>
          <button
            type="button"
            className="btn-primary"
            style={{ padding: '10px 16px', fontSize: 14, minHeight: 44 }}
            onClick={() => bukaModalAkun()}
            disabled={classes.length === 0}
            title={classes.length === 0 ? 'Buat kelas terlebih dahulu' : 'Buat akun siswa baru'}
          >
            <UserPlus size={17} /> Tambah Akun Siswa Baru
          </button>
        </div>
        {error && <p className="notice-error" style={{ marginBottom: 12 }}>{error}</p>}
        {msg && <p className="notice-success" style={{ marginBottom: 12 }}>{msg}</p>}
        <form onSubmit={simpanKelas} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input className="input-field" style={{ maxWidth: 360 }} placeholder="Nama kelas (contoh: Kelas V-A)" value={className} onChange={(e) => setClassName(e.target.value)} />
          <button className="btn-primary" type="submit" disabled={saving || !className.trim()}>
            <Plus size={18} /> {saving ? 'Menyimpan...' : editingClassId ? 'Simpan Perubahan' : 'Buat Kelas'}
          </button>
          {editingClassId && (
            <button type="button" className="btn-secondary" onClick={resetFormKelas}>Batal Edit</button>
          )}
        </form>
        {editingClassId && (
          <p style={{ margin: '10px 0 0 0', fontSize: 13, color: '#7A5A30' }}>
            Sedang mengubah nama kelas. Kode kelas tidak berubah.
          </p>
        )}
      </div>

      <div className="card-surface" style={{ padding: 20 }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: 20, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Daftar Kelas</h3>
        {loading ? <p style={{ color: '#7A5A30' }}>Memuat kelas...</p> : classes.length === 0 ? (
          <p style={{ color: '#7A5A30' }}>Belum ada kelas.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '2px solid #F0E2CD' }}>
                  <th style={th}>Nama Kelas</th>
                  <th style={th}>Kode Kelas</th>
                  <th style={th}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((cls) => (
                  <tr key={cls.id} style={{ borderBottom: '1px solid #F5EADB' }}>
                    <td style={td}>{cls.class_name}</td>
                    <td style={td}><code style={{ background: '#FFF8ED', padding: '4px 8px', borderRadius: 6, fontWeight: 700 }}>{cls.class_code}</code></td>
                    <td style={td}>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button className="btn-secondary" style={{ padding: '8px 12px' }} onClick={() => loadStudents(cls)}>Lihat Siswa</button>
                        <button className="btn-secondary" style={{ padding: '8px 12px' }} onClick={() => bukaModalAkun(cls)} title={`Tambah akun siswa di ${cls.class_name}`}>
                          <UserPlus size={15} /> Tambah Akun
                        </button>
                        <button className="btn-secondary" style={{ padding: '8px 10px' }} onClick={() => mulaiEditKelas(cls)} aria-label={`Edit kelas ${cls.class_name}`} title="Edit nama kelas">
                          <Pencil size={16} />
                        </button>
                        <button className="btn-secondary" style={{ padding: '8px 10px', color: '#A63A3A' }} onClick={() => hapusKelas(cls)} aria-label={`Hapus kelas ${cls.class_name}`} title="Hapus kelas">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedClass && (
        <div className="card-surface" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
            <h3 style={{ margin: 0, fontSize: 20, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Siswa di {selectedClass.class_name}</h3>
            <button type="button" className="btn-secondary" style={{ padding: '8px 13px', fontSize: 13.5 }} onClick={() => bukaModalAkun(selectedClass)}>
              <UserPlus size={16} /> Tambah Akun Siswa
            </button>
          </div>
          <p style={{ margin: '0 0 12px 0', color: '#7A5A30', fontSize: 14 }}>Kode kelas: <strong>{selectedClass.class_code}</strong></p>
          {students.length === 0 ? (
            <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.8 }}>
              Belum ada siswa yang bergabung. Siswa bisa mendaftar sendiri memakai kode kelas di atas, atau guru membuatkan akun lewat tombol Tambah Akun Siswa.
            </p>
          ) : (
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
              {students.map((s) => (
                <li key={s.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap', padding: '10px 12px', borderRadius: 12, background: '#FFFBF0', border: '2px solid #F0E2CD' }}>
                  <strong style={{ color: '#4A2C00' }}>{s.full_name || '(Tanpa nama)'}</strong>
                  <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    {s.username ? (
                      <span className="chip" style={{ fontSize: 12 }}>Username: <code style={{ fontWeight: 700 }}>{s.username}</code></span>
                    ) : (
                      <span style={{ fontSize: 12, color: '#8A6A3E', fontWeight: 600 }}>Belum punya username</span>
                    )}
                    {s.participant_no && (
                      <span className="chip" style={{ fontSize: 12 }}>No. Peserta: {s.participant_no}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <Modal
        open={akunOpen}
        onClose={tutupModalAkun}
        title="Tambah Akun Siswa Baru"
        subtitle="Akun siswa"
        maxWidth={580}
        footer={(
          <>
            <button type="button" className="btn-secondary" onClick={tutupModalAkun} disabled={akunSaving}>Batal</button>
            <button type="submit" form="formTambahAkunSiswa" className="btn-primary" disabled={akunSaving || classes.length === 0}>
              {akunSaving ? <><RefreshCw size={17} className="spin-slow" /> Menyimpan...</> : 'Simpan'}
            </button>
          </>
        )}
      >
        <form id="formTambahAkunSiswa" onSubmit={simpanAkunSiswa} style={{ display: 'grid', gap: 12 }} noValidate>
          {akunError && (
            <div className="notice-error" style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
              <span style={{ flex: 1 }}>{akunError}</span>
            </div>
          )}

          <div>
            <label htmlFor="akunNama" style={labelStyle}>Nama Lengkap</label>
            <input
              id="akunNama"
              className="input-field"
              value={akunForm.full_name}
              onChange={(e) => ubahFieldAkun({ full_name: e.target.value })}
              placeholder="Contoh: Ni Putu Tresnya Findiani"
              autoComplete="off"
            />
          </div>

          <div className="akun-form-grid">
            <div>
              <label htmlFor="akunUsername" style={labelStyle}>Username</label>
              <input
                id="akunUsername"
                className="input-field"
                value={akunForm.username}
                onChange={(e) => ubahFieldAkun({ username: normalisasiUsername(e.target.value) })}
                placeholder="contoh: putu.tresnya"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
              />
            </div>
            <div>
              <label htmlFor="akunPassword" style={labelStyle}>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="akunPassword"
                  type={akunShowPassword ? 'text' : 'password'}
                  className="input-field"
                  value={akunForm.password}
                  onChange={(e) => ubahFieldAkun({ password: e.target.value })}
                  placeholder="Minimal 6 karakter"
                  autoComplete="new-password"
                  style={{ paddingRight: 48 }}
                />
                <button
                  type="button"
                  onClick={() => { sound.click(); setAkunShowPassword((v) => !v) }}
                  aria-label={akunShowPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#7A5A30', padding: 8, minWidth: 40, minHeight: 40, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  {akunShowPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>

          <div className="akun-form-grid">
            <div>
              <label htmlFor="akunKelas" style={labelStyle}>Kelas</label>
              <select
                id="akunKelas"
                className="input-field"
                value={akunForm.class_id}
                onChange={(e) => ubahFieldAkun({ class_id: e.target.value })}
              >
                {classes.length === 0 && <option value="">Belum ada kelas</option>}
                {classes.map((c) => <option key={c.id} value={c.id}>{c.class_name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="akunPeserta" style={labelStyle}>No. Peserta</label>
              <input
                id="akunPeserta"
                className="input-field"
                value={akunForm.participant_no}
                onChange={(e) => ubahFieldAkun({ participant_no: e.target.value })}
                placeholder="Contoh: 05-001 (opsional)"
                autoComplete="off"
              />
            </div>
          </div>

          <p style={{ margin: 0, fontSize: 13, color: '#8A6A3E', lineHeight: 1.7 }}>
            Siswa masuk memakai <strong>username</strong> dan kata sandi ini. Username harus unik, 3-30 karakter, dan hanya boleh berisi huruf kecil, angka, titik, atau garis bawah.
            Kata sandi tidak ditampilkan lagi setelah akun disimpan, jadi catat dan sampaikan kepada siswa sebelum menutup dialog.
          </p>
        </form>
      </Modal>
    </div>
  )
}

function KelolaSoal({ teacherId, category, title }) {
  const emptyForm = { sub_topic: SUB_TOPIKS[0], question_text: '', optionA: '', optionB: '', optionC: '', optionD: '', correct_answer: 'A', explanation: '' }
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)

  const load = async () => {
    setLoading(true)
    setError('')
    const { data, error: err } = await supabase
      .from('questions')
      .select('id, sub_topic, question_text, options, correct_answer, explanation, created_at')
      .eq('category', category)
      .order('created_at', { ascending: false })
    if (err) setError('Gagal memuat soal.')
    else setItems(data || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [category])

  const startEdit = (q) => {
    setEditingId(q.id)
    setForm({
      sub_topic: q.sub_topic || SUB_TOPIKS[0],
      question_text: q.question_text || '',
      optionA: q.options?.A || '',
      optionB: q.options?.B || '',
      optionC: q.options?.C || '',
      optionD: q.options?.D || '',
      correct_answer: q.correct_answer || 'A',
      explanation: q.explanation || '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const resetForm = () => { setForm(emptyForm); setEditingId(null) }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setMsg('')

    const payload = {
      category,
      sub_topic: form.sub_topic,
      question_text: form.question_text.trim(),
      options: { A: form.optionA.trim(), B: form.optionB.trim(), C: form.optionC.trim(), D: form.optionD.trim() },
      correct_answer: form.correct_answer,
      explanation: form.explanation.trim(),
      created_by: teacherId,
    }

    let err
    if (editingId) {
      ({ error: err } = await supabase.from('questions').update(payload).eq('id', editingId))
    } else {
      ({ error: err } = await supabase.from('questions').insert(payload))
    }

    setSaving(false)
    if (err) { setError('Gagal menyimpan soal. Periksa koneksi atau konfigurasi database.'); console.error(err.message); return }
    setMsg(editingId ? 'Soal berhasil diperbarui.' : 'Soal berhasil ditambahkan.')
    resetForm()
    load()
  }

  const handleDelete = async (id) => {
    const ok = window.confirm('Hapus soal ini? Tindakan ini tidak dapat dibatalkan.')
    if (!ok) return
    const { error: err } = await supabase.from('questions').delete().eq('id', id)
    if (err) { setError('Gagal menghapus soal.'); return }
    setItems((prev) => prev.filter((x) => x.id !== id))
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="card-surface" style={{ padding: 20 }}>
        <h2 style={{ margin: '0 0 8px 0', fontSize: 24, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>{title}</h2>
        <p style={{ margin: '0 0 16px 0', color: '#7A5A30' }}>Isi soal, pilihan jawaban, kunci jawaban, dan pembahasan.</p>
        {error && <p className="notice-error" style={{ marginBottom: 12 }}>{error}</p>}
        {msg && <p className="notice-success" style={{ marginBottom: 12 }}>{msg}</p>}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 240px) minmax(0, 1fr)', gap: 12 }}>
            <div>
              <label style={labelStyle}>Sub-topik</label>
              <select className="input-field" value={form.sub_topic} onChange={(e) => setForm({ ...form, sub_topic: e.target.value })}>
                {SUB_TOPIKS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Pertanyaan</label>
              <textarea className="input-field" rows={3} value={form.question_text} onChange={(e) => setForm({ ...form, question_text: e.target.value })} required style={{ resize: 'vertical' }} />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
            {['A', 'B', 'C', 'D'].map((k) => (
              <div key={k}>
                <label style={labelStyle}>Pilihan {k}</label>
                <input className="input-field" value={form[`option${k}`]} onChange={(e) => setForm({ ...form, [`option${k}`]: e.target.value })} required />
              </div>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 180px) minmax(0, 1fr)', gap: 12 }}>
            <div>
              <label style={labelStyle}>Kunci jawaban</label>
              <select className="input-field" value={form.correct_answer} onChange={(e) => setForm({ ...form, correct_answer: e.target.value })}>
                {['A', 'B', 'C', 'D'].map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Pembahasan</label>
              <textarea className="input-field" rows={2} value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} style={{ resize: 'vertical' }} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn-primary" type="submit" disabled={saving}><Plus size={18} /> {saving ? 'Menyimpan...' : (editingId ? 'Simpan Perubahan' : 'Tambah Soal')}</button>
            {editingId && <button type="button" className="btn-secondary" onClick={resetForm}>Batal Edit</button>}
          </div>
        </form>
      </div>

      <div className="card-surface" style={{ padding: 20 }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: 20, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Daftar Soal</h3>
        {loading ? <p style={{ color: '#7A5A30' }}>Memuat soal...</p> : items.length === 0 ? (
          <p style={{ color: '#7A5A30' }}>Belum ada soal.</p>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {items.map((q, i) => (
              <div key={q.id} style={{ border: '2px solid #F0E2CD', borderRadius: 14, padding: 14, background: '#FFFBF0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: '0 0 6px 0', fontSize: 12, color: '#8A6A3E', fontWeight: 700 }}>{i + 1}. {q.sub_topic}</p>
                    <p style={{ margin: 0, color: '#4A2C00', lineHeight: 1.7 }}>{q.question_text}</p>
                    <p style={{ margin: '8px 0 0 0', fontSize: 13, color: '#7A5A30' }}>Kunci: <strong>{q.correct_answer}</strong></p>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn-secondary" style={{ padding: '8px 10px' }} onClick={() => startEdit(q)} aria-label="Edit soal"><Pencil size={16} /></button>
                    <button className="btn-secondary" style={{ padding: '8px 10px', color: '#A63A3A' }} onClick={() => handleDelete(q.id)} aria-label="Hapus soal"><Trash2 size={16} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <style>{`@media (max-width: 900px){ form > div[style*="grid-template-columns"]{ grid-template-columns: 1fr !important; } }`}</style>
    </div>
  )
}

function KelolaKunci({ teacherId }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [savingId, setSavingId] = useState(null)

  const load = async () => {
    setLoading(true); setError('')
    const { data, error: err } = await supabase
      .from('questions')
      .select('id, category, sub_topic, question_text, options, correct_answer, explanation')
      .order('category', { ascending: true })
      .order('created_at', { ascending: false })
    if (err) setError('Gagal memuat data soal.')
    else setItems(data || [])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const updateItem = (id, patch) => {
    setItems((prev) => prev.map((q) => q.id === id ? { ...q, ...patch } : q))
  }

  const save = async (q) => {
    setSavingId(q.id); setError(''); setMsg('')
    const { error: err } = await supabase
      .from('questions')
      .update({ correct_answer: q.correct_answer, explanation: q.explanation })
      .eq('id', q.id)
    setSavingId(null)
    if (err) {
      console.error('Gagal menyimpan kunci jawaban:', err.message)
      if (/terpasang pada ujian CBT/i.test(String(err.message || ''))) {
        setError('Kunci jawaban soal ini terkunci karena soal terpasang pada ujian CBT yang sudah dipublikasikan atau ditutup.')
      } else {
        setError('Gagal menyimpan perubahan kunci jawaban.')
      }
    } else {
      setMsg('Kunci jawaban berhasil diperbarui.')
      sound.success()
    }
  }

  return (
    <div className="card-surface" style={{ padding: 20 }}>
      <h2 style={{ margin: '0 0 8px 0', fontSize: 24, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Pengelolaan Kunci Jawaban</h2>
      <p style={{ margin: '0 0 16px 0', color: '#7A5A30' }}>Perbarui kunci jawaban dan pembahasan untuk soal Bank Soal, Soal CBT, maupun soal game. Soal CBT yang sudah terpasang pada ujian berstatus Dipublikasikan atau Ditutup terkunci demi keadilan penilaian.</p>
      {error && <p className="notice-error" style={{ marginBottom: 12 }}>{error}</p>}
      {msg && <p className="notice-success" style={{ marginBottom: 12 }}>{msg}</p>}
      {loading ? <p style={{ color: '#7A5A30' }}>Memuat soal...</p> : items.length === 0 ? <p style={{ color: '#7A5A30' }}>Belum ada soal.</p> : (
        <div style={{ display: 'grid', gap: 12 }}>
          {items.map((q) => (
            <div key={q.id} style={{ border: '2px solid #F0E2CD', borderRadius: 14, padding: 14 }}>
              <p style={{ margin: '0 0 4px 0', fontSize: 12, color: '#8A6A3E', fontWeight: 700 }}>{LABEL_KATEGORI[q.category] || q.category} / {q.sub_topic}</p>
              <p style={{ margin: '0 0 10px 0', color: '#4A2C00', lineHeight: 1.7 }}>{q.question_text}</p>
              <div style={{ display: 'grid', gridTemplateColumns: '140px minmax(0,1fr) auto', gap: 10, alignItems: 'end' }}>
                <div>
                  <label style={labelStyle}>Kunci</label>
                  <select className="input-field" value={q.correct_answer} onChange={(e) => updateItem(q.id, { correct_answer: e.target.value })}>
                    {['A','B','C','D'].map((k) => <option key={k} value={k}>{k}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Pembahasan</label>
                  <input className="input-field" value={q.explanation || ''} onChange={(e) => updateItem(q.id, { explanation: e.target.value })} />
                </div>
                <button className="btn-primary" style={{ padding: '12px 16px' }} onClick={() => save(q)} disabled={savingId === q.id}>
                  {savingId === q.id ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      <style>{`@media (max-width: 900px){ .card-surface div[style*="grid-template-columns: 140px"]{ grid-template-columns: 1fr !important; } }`}</style>
    </div>
  )
}

function RekapNilai({ teacherId }) {
  const [classes, setClasses] = useState([])
  const [classId, setClassId] = useState('')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadClasses = async () => {
      const { data } = await supabase.from('classes').select('id, class_name').eq('teacher_id', teacherId).order('class_name')
      setClasses(data || [])
      if (data && data.length > 0) setClassId(data[0].id)
    }
    if (teacherId) loadClasses()
  }, [teacherId])

  const loadScores = async () => {
    if (!classId) { setRows([]); return }
    setLoading(true); setError('')
    // Ambil siswa di kelas
    const { data: students, error: sErr } = await supabase
      .from('profiles')
      .select('id, full_name')
      .eq('class_id', classId)
      .eq('role', 'siswa')
    if (sErr) { setError('Gagal memuat data siswa.'); setLoading(false); return }
    const ids = (students || []).map((s) => s.id)
    if (ids.length === 0) { setRows([]); setLoading(false); return }

    const { data: scores, error: scErr } = await supabase
      .from('student_scores')
      .select('student_id, activity_type, score, max_score, completed_at')
      .in('student_id', ids)
      .order('completed_at', { ascending: false })
    if (scErr) { setError('Gagal memuat nilai.'); setLoading(false); return }

    const map = {}
    for (const s of students) {
      map[s.id] = { name: s.full_name || '(Tanpa nama)', game: '-', bank: '-', simulasi: '-', cbt: '-' }
    }
    for (const sc of (scores || [])) {
      const r = map[sc.student_id]
      if (!r) continue
      const val = `${sc.score}/${sc.max_score}`
      if (sc.activity_type === 'game_petualangan' && r.game === '-') r.game = val
      if (sc.activity_type === 'bank_soal' && r.bank === '-') r.bank = val
      if (sc.activity_type === 'simulasi_drag_drop' && r.simulasi === '-') r.simulasi = val
      if (sc.activity_type === 'cbt') {
        const angkaBaru = Number(sc.score) || 0
        const angkaLama = r.cbt === '-' ? -1 : parseInt(r.cbt, 10)
        if (angkaBaru > angkaLama) r.cbt = val
      }
    }
    setRows(Object.values(map))
    setLoading(false)
  }

  useEffect(() => { loadScores() }, [classId])

  const kelasTerpilih = classes.find((c) => c.id === classId)

  const headerEkspor = ['Nama Siswa', 'Misi Inti Bumi', 'Game Petualangan', 'Bank Soal', 'Ujian CBT']
  const barisEkspor = () => rows.map((r) => [r.name, r.simulasi, r.game, r.bank, r.cbt])

  const exportCsv = () => {
    if (rows.length === 0) return
    sound.click()
    unduhCsv(`rekap-nilai-${kelasTerpilih?.class_name || 'kelas'}`.replace(/\s+/g, '-').toLowerCase(), headerEkspor, barisEkspor())
  }

  const exportExcel = () => {
    if (rows.length === 0) return
    sound.click()
    unduhExcel(
      `rekap-nilai-${kelasTerpilih?.class_name || 'kelas'}`.replace(/\s+/g, '-').toLowerCase(),
      headerEkspor,
      barisEkspor(),
      `Rekap Nilai ${kelasTerpilih?.class_name || ''}`.trim()
    )
  }

  return (
    <div className="card-surface" style={{ padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: '0 0 8px 0', fontSize: 24, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Rekap Nilai Murid</h2>
          <p style={{ margin: 0, color: '#7A5A30' }}>Lihat nilai Misi Inti Bumi, Game Petualangan, Bank Soal, dan nilai terbaik Ujian CBT per kelas.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn-secondary" onClick={loadScores}><RefreshCw size={16} /> Muat ulang</button>
          <button className="btn-secondary" onClick={exportCsv} disabled={rows.length === 0}><Download size={16} /> Ekspor CSV</button>
          <button className="btn-primary" onClick={exportExcel} disabled={rows.length === 0}><Download size={16} /> Ekspor Excel</button>
        </div>
      </div>

      {error && <p className="notice-error" style={{ marginBottom: 12 }}>{error}</p>}

      <div style={{ maxWidth: 320, marginBottom: 16 }}>
        <label style={labelStyle}>Pilih kelas</label>
        <select className="input-field" value={classId} onChange={(e) => setClassId(e.target.value)}>
          <option value="">-- Pilih kelas --</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.class_name}</option>)}
        </select>
      </div>

      {loading ? <p style={{ color: '#7A5A30' }}>Memuat nilai...</p> : rows.length === 0 ? (
        <p style={{ color: '#7A5A30' }}>Belum ada data nilai untuk kelas ini.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 700 }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '2px solid #F0E2CD' }}>
                <th style={th}>Nama Siswa</th>
                <th style={th}>Misi Inti Bumi</th>
                <th style={th}>Game Petualangan</th>
                <th style={th}>Bank Soal</th>
                <th style={th}>Ujian CBT</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #F5EADB' }}>
                  <td style={td}>{r.name}</td>
                  <td style={td}>{r.simulasi}</td>
                  <td style={td}>{r.game}</td>
                  <td style={td}>{r.bank}</td>
                  <td style={td}>{r.cbt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

const th = { padding: '10px 8px', fontSize: 13, color: '#7A5A30', fontWeight: 800 }
const td = { padding: '12px 8px', fontSize: 14, color: '#4A2C00', verticalAlign: 'top' }
const labelStyle = { display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }
