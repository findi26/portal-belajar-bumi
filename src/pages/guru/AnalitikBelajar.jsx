import { useEffect, useMemo, useState } from 'react'
import {
  Activity, AlertTriangle, Award, BookOpen, CheckCircle2, Clock,
  LogIn, RefreshCw, Users,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { sound } from '../../lib/sound'

const MODUL = [
  { id: 'scrapbook', label: 'Scrapbook Digital' },
  { id: 'poster', label: 'Poster Interaktif' },
  { id: 'video', label: 'Video Pembelajaran' },
  { id: 'simulasi', label: 'Misi Inti Bumi' },
  { id: 'game', label: 'Game Petualangan' },
  { id: 'banksoal', label: 'Bank Soal' },
  { id: 'cbt', label: 'Ujian CBT' },
]

const MODUL_IDS = MODUL.map((m) => m.id)

const AKTIVITAS_KE_MODUL = {
  simulasi_drag_drop: 'simulasi',
  game_petualangan: 'game',
  bank_soal: 'banksoal',
  cbt: 'cbt',
}

const LABEL_AKTIVITAS = {
  simulasi_drag_drop: 'Misi Inti Bumi',
  game_petualangan: 'Game',
  bank_soal: 'Bank Soal',
  cbt: 'CBT',
}

function isMissingTable(err) {
  if (!err) return false
  const pesan = String(err.message || '')
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    /does not exist|could not find the table|schema cache/i.test(pesan)
  )
}

function formatDurasi(totalDetik) {
  const detik = Math.max(0, Math.round(Number(totalDetik) || 0))
  if (detik < 60) return `${detik} detik`
  const menit = Math.floor(detik / 60)
  if (menit < 60) return `${menit} menit`
  const jam = Math.floor(menit / 60)
  const sisaMenit = menit % 60
  return sisaMenit === 0 ? `${jam} jam` : `${jam} jam ${sisaMenit} menit`
}

function formatTanggal(value, denganWaktu = false) {
  if (!value) return '-'
  const tanggal = new Date(value)
  if (Number.isNaN(tanggal.getTime())) return '-'
  return tanggal.toLocaleString('id-ID', denganWaktu
    ? { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }
    : { day: '2-digit', month: 'short', year: 'numeric' })
}

function persen(nilai, maks) {
  const n = Number(nilai) || 0
  const m = Number(maks) || 0
  if (m <= 0) return 0
  return Math.max(0, Math.min(100, Math.round((n / m) * 100)))
}

async function ambilPerBagian(ids, buatQuery, ukuran = 150) {
  const hasil = []
  for (let i = 0; i < ids.length; i += ukuran) {
    const bagian = ids.slice(i, i + ukuran)
    const { data, error } = await buatQuery(bagian)
    if (error) throw error
    if (data) hasil.push(...data)
  }
  return hasil
}

function KartuRingkasan({ icon: Icon, label, nilai, keterangan, warna = '#9B5DE5' }) {
  return (
    <div style={{ background: '#FFFBF0', border: '2px solid #F0E2CD', borderRadius: 16, padding: 16, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
      <div style={{ width: 40, height: 40, borderRadius: 12, background: warna, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={20} />
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#8A6A3E', textTransform: 'uppercase', letterSpacing: '.03em' }}>{label}</div>
        <div style={{ fontFamily: 'Fredoka, sans-serif', fontSize: 24, color: '#4A2C00', lineHeight: 1.2 }}>{nilai}</div>
        {keterangan && <div style={{ fontSize: 12, color: '#7A5A30', marginTop: 2 }}>{keterangan}</div>}
      </div>
    </div>
  )
}

const th = {
  textAlign: 'left',
  padding: '10px 12px',
  fontSize: 12,
  fontWeight: 800,
  color: '#7A5A30',
  textTransform: 'uppercase',
  letterSpacing: '.03em',
  borderBottom: '2px solid #E4D5C0',
  whiteSpace: 'nowrap',
}

const td = {
  padding: '12px',
  fontSize: 14,
  color: '#4A2C00',
  borderBottom: '1px solid #F0E2CD',
  verticalAlign: 'top',
}

export default function AnalitikBelajar({ teacherId }) {
  const [classes, setClasses] = useState([])
  const [classId, setClassId] = useState('all')
  const [students, setStudents] = useState([])
  const [events, setEvents] = useState([])
  const [scores, setScores] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [setupNeeded, setSetupNeeded] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let aktif = true
    const muatKelas = async () => {
      if (!teacherId) return
      const { data, error: err } = await supabase
        .from('classes')
        .select('id, class_name')
        .eq('teacher_id', teacherId)
        .order('class_name')
      if (!aktif) return
      if (err) {
        setError('Gagal memuat daftar kelas.')
        return
      }
      setClasses(data || [])
    }
    muatKelas()
    return () => { aktif = false }
  }, [teacherId])

  useEffect(() => {
    let aktif = true

    const muatData = async () => {
      if (!teacherId) return
      setLoading(true)
      setError('')
      setSetupNeeded(false)

      const { data: kelasData, error: kelasErr } = await supabase
        .from('classes')
        .select('id, class_name')
        .eq('teacher_id', teacherId)
        .order('class_name')

      if (!aktif) return
      if (kelasErr) {
        setError('Gagal memuat daftar kelas.')
        setLoading(false)
        return
      }

      const daftarKelas = kelasData || []
      setClasses(daftarKelas)

      const kelasIds = classId === 'all' ? daftarKelas.map((k) => k.id) : [classId]
      if (kelasIds.length === 0) {
        setStudents([])
        setEvents([])
        setScores([])
        setLoading(false)
        return
      }

      let kueriSiswa = supabase
        .from('profiles')
        .select('id, full_name, class_id')
        .eq('role', 'siswa')
      kueriSiswa = classId === 'all' ? kueriSiswa.in('class_id', kelasIds) : kueriSiswa.eq('class_id', classId)

      const { data: siswaData, error: siswaErr } = await kueriSiswa.order('full_name')
      if (!aktif) return
      if (siswaErr) {
        setError('Gagal memuat daftar siswa.')
        setLoading(false)
        return
      }

      const daftarSiswa = siswaData || []
      setStudents(daftarSiswa)
      const ids = daftarSiswa.map((s) => s.id)

      if (ids.length === 0) {
        setEvents([])
        setScores([])
        setLoading(false)
        return
      }

      let dataEvent = []
      let eventGagal = false
      try {
        dataEvent = await ambilPerBagian(ids, (bagian) => supabase
          .from('learning_events')
          .select('student_id, event_type, resource, duration_seconds, created_at')
          .in('student_id', bagian)
          .order('created_at', { ascending: false }))
      } catch (errEvent) {
        eventGagal = true
        if (isMissingTable(errEvent)) {
          setSetupNeeded(true)
        } else {
          setError('Gagal memuat data aktivitas belajar siswa.')
          console.error('Gagal memuat learning_events:', errEvent.message)
        }
      }

      if (!aktif) return

      let dataSkor = []
      try {
        dataSkor = await ambilPerBagian(ids, (bagian) => supabase
          .from('student_scores')
          .select('student_id, activity_type, score, max_score, completed_at')
          .in('student_id', bagian)
          .order('completed_at', { ascending: false }))
      } catch (errSkor) {
        if (!eventGagal && !setupNeeded) setError('Gagal memuat data penilaian siswa.')
        console.error('Gagal memuat student_scores:', errSkor.message)
      }

      if (!aktif) return
      setEvents(dataEvent)
      setScores(dataSkor)
      setLoading(false)
    }

    muatData()
    return () => { aktif = false }
  }, [teacherId, classId, refreshKey])

  const kelasMap = useMemo(() => {
    const map = new Map()
    classes.forEach((k) => map.set(k.id, k.class_name))
    return map
  }, [classes])

  const statistik = useMemo(() => {
    const perSiswa = new Map()

    for (const siswa of students) {
      perSiswa.set(siswa.id, {
        id: siswa.id,
        nama: siswa.full_name || '(Tanpa nama)',
        kelas: kelasMap.get(siswa.class_id) || '-',
        login: 0,
        loginTerakhir: null,
        tampilanMateri: 0,
        totalDetik: 0,
        videoDetik: 0,
        modul: new Set(),
        skor: {
          game_petualangan: [],
          bank_soal: [],
          simulasi_drag_drop: [],
          cbt: [],
        },
        terakhirAktif: null,
      })
    }

    for (const ev of events) {
      const row = perSiswa.get(ev.student_id)
      if (!row) continue

      if (ev.created_at && (!row.terakhirAktif || ev.created_at > row.terakhirAktif)) {
        row.terakhirAktif = ev.created_at
      }

      if (ev.event_type === 'login') {
        row.login += 1
        if (!row.loginTerakhir || ev.created_at > row.loginTerakhir) row.loginTerakhir = ev.created_at
      } else if (ev.event_type === 'material_view') {
        row.tampilanMateri += 1
        if (ev.resource) row.modul.add(ev.resource)
      } else if (ev.event_type === 'time_spent') {
        const detik = Math.max(0, Number(ev.duration_seconds) || 0)
        row.totalDetik += detik
        if (ev.resource) row.modul.add(ev.resource)
        if (ev.resource === 'video') row.videoDetik += detik
      }
    }

    const semuaPersen = []

    for (const sc of scores) {
      const row = perSiswa.get(sc.student_id)
      if (!row) continue
      const nilaiPersen = persen(sc.score, sc.max_score)
      if (row.skor[sc.activity_type]) row.skor[sc.activity_type].push(nilaiPersen)
      semuaPersen.push(nilaiPersen)
      const modul = AKTIVITAS_KE_MODUL[sc.activity_type]
      if (modul) row.modul.add(modul)
    }

    const baris = [...perSiswa.values()].map((row) => {
      const modulSelesai = MODUL_IDS.filter((id) => row.modul.has(id))
      const skorRata = {}
      for (const tipe of Object.keys(row.skor)) {
        const daftar = row.skor[tipe]
        skorRata[tipe] = daftar.length > 0
          ? Math.round(daftar.reduce((a, b) => a + b, 0) / daftar.length)
          : null
      }
      return {
        ...row,
        modulSelesai: modulSelesai.length,
        completion: Math.round((modulSelesai.length / MODUL.length) * 100),
        skorRata,
      }
    })

    baris.sort((a, b) => b.completion - a.completion || a.nama.localeCompare(b.nama))

    const siswaAktif = baris.filter((r) => r.login > 0 || r.tampilanMateri > 0 || r.totalDetik > 0).length
    const totalLogin = baris.reduce((a, r) => a + r.login, 0)
    const totalTampilan = baris.reduce((a, r) => a + r.tampilanMateri, 0)
    const totalVideo = baris.reduce((a, r) => a + r.videoDetik, 0)
    const rataNilai = semuaPersen.length > 0
      ? Math.round(semuaPersen.reduce((a, b) => a + b, 0) / semuaPersen.length)
      : null
    const rataCompletion = baris.length > 0
      ? Math.round(baris.reduce((a, r) => a + r.completion, 0) / baris.length)
      : 0

    const modulStat = MODUL.map((m) => {
      const jumlah = baris.filter((r) => r.modul.has(m.id)).length
      return {
        ...m,
        jumlah,
        persentase: baris.length > 0 ? Math.round((jumlah / baris.length) * 100) : 0,
      }
    })

    return {
      baris,
      totalLogin,
      siswaAktif,
      totalTampilan,
      totalVideo,
      rataNilai,
      rataCompletion,
      modulStat,
      jumlahSiswa: baris.length,
    }
  }, [students, events, scores, kelasMap])

  const perluSetup = setupNeeded

  return (
    <div className="card-surface" style={{ padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: '0 0 6px 0', fontSize: 24, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Learning Analytics</h2>
          <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.7, maxWidth: 640 }}>
            Pantau login, akses materi, durasi video, penilaian, dan ketuntasan belajar siswa di kelas yang Anda ampu.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <label htmlFor="filterKelasAnalitik" style={{ fontSize: 13, fontWeight: 700, color: '#5B4326' }}>Kelas</label>
          <select
            id="filterKelasAnalitik"
            className="input-field"
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            style={{ maxWidth: 260, padding: '10px 12px' }}
          >
            <option value="all">Semua kelas</option>
            {classes.map((k) => (
              <option key={k.id} value={k.id}>{k.class_name}</option>
            ))}
          </select>
          <button
            className="btn-secondary"
            style={{ padding: '10px 14px', fontSize: 14 }}
            onClick={() => { sound.click(); setRefreshKey((n) => n + 1) }}
            disabled={loading}
          >
            <RefreshCw size={16} /> {loading ? 'Memuat...' : 'Muat ulang'}
          </button>
        </div>
      </div>

      {perluSetup && (
        <div className="notice-warning" style={{ marginBottom: 16, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Tabel learning_events belum tersedia.</strong>
            <p style={{ margin: '4px 0 0 0' }}>
              Jalankan berkas <code>supabase/learning_analytics.sql</code> di Supabase SQL Editor. Setelah tabel dibuat,
              data login, akses materi, dan durasi video akan terisi otomatis. Data penilaian tetap tampil karena tersimpan di
              tabel student_scores.
            </p>
          </div>
        </div>
      )}

      {error && <div className="notice-error" style={{ marginBottom: 16 }}>{error}</div>}

      {!loading && classes.length === 0 ? (
        <div style={{ padding: '32px 12px', textAlign: 'center', color: '#7A5A30' }}>
          <Users size={32} style={{ marginBottom: 8 }} />
          <p style={{ margin: 0, fontWeight: 700 }}>Belum ada kelas.</p>
          <p style={{ margin: '4px 0 0 0' }}>Buat kelas terlebih dahulu pada tab Kelas agar data belajar siswa dapat dipantau.</p>
        </div>
      ) : loading ? (
        <div style={{ padding: '36px 12px', textAlign: 'center', color: '#7A5A30' }}>
          <Activity size={32} style={{ marginBottom: 8 }} />
          <p style={{ margin: 0 }}>Memuat data belajar siswa...</p>
        </div>
      ) : statistik.jumlahSiswa === 0 ? (
        <div style={{ padding: '32px 12px', textAlign: 'center', color: '#7A5A30' }}>
          <Users size={32} style={{ marginBottom: 8 }} />
          <p style={{ margin: 0, fontWeight: 700 }}>Belum ada siswa pada kelas ini.</p>
          <p style={{ margin: '4px 0 0 0' }}>Bagikan kode kelas kepada siswa agar mereka dapat bergabung.</p>
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 20 }}>
            <KartuRingkasan
              icon={Users}
              label="Siswa"
              nilai={statistik.jumlahSiswa}
              keterangan={`${statistik.siswaAktif} siswa pernah aktif`}
              warna="#9B5DE5"
            />
            <KartuRingkasan
              icon={LogIn}
              label="Total Login"
              nilai={statistik.totalLogin}
              keterangan="Sejak pencatatan dimulai"
              warna="#3E8ED0"
            />
            <KartuRingkasan
              icon={BookOpen}
              label="Akses Materi"
              nilai={statistik.totalTampilan}
              keterangan="Total kunjungan modul"
              warna="#D98324"
            />
            <KartuRingkasan
              icon={Clock}
              label="Waktu Video"
              nilai={formatDurasi(statistik.totalVideo)}
              keterangan="Akumulasi seluruh siswa"
              warna="#2E8B57"
            />
            <KartuRingkasan
              icon={Award}
              label="Rata-rata Nilai"
              nilai={statistik.rataNilai == null ? '-' : `${statistik.rataNilai}%`}
              keterangan="Game, bank soal, simulasi, CBT"
              warna="#C0504D"
            />
            <KartuRingkasan
              icon={CheckCircle2}
              label="Rata-rata Completion"
              nilai={`${statistik.rataCompletion}%`}
              keterangan={`${MODUL.length} modul pembelajaran`}
              warna="#7048B6"
            />
          </div>

          <div style={{ marginBottom: 22 }}>
            <h3 style={{ margin: '0 0 10px 0', fontSize: 18, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Ketuntasan per Modul</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
              {statistik.modulStat.map((m) => (
                <div key={m.id} style={{ border: '2px solid #F0E2CD', borderRadius: 14, padding: 12, background: '#FFFBF0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
                    <span style={{ fontWeight: 700, color: '#4A2C00', fontSize: 14 }}>{m.label}</span>
                    <span style={{ fontSize: 12, color: '#7A5A30', fontWeight: 700 }}>{m.jumlah}/{statistik.jumlahSiswa} siswa</span>
                  </div>
                  <div style={{ marginTop: 8, height: 10, borderRadius: 999, background: '#F0E2CD', overflow: 'hidden' }}>
                    <div style={{ width: `${m.persentase}%`, height: '100%', borderRadius: 999, background: 'linear-gradient(90deg, #B07EF0 0%, #9B5DE5 100%)' }} />
                  </div>
                  <div style={{ marginTop: 4, fontSize: 12, color: '#8A6A3E', fontWeight: 700 }}>{m.persentase}% siswa mengakses</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 style={{ margin: '0 0 10px 0', fontSize: 18, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Data per Siswa</h3>
            <div style={{ overflowX: 'auto', border: '2px solid #F0E2CD', borderRadius: 14 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 1020 }}>
                <thead>
                  <tr style={{ background: '#FFF8ED' }}>
                    <th style={th}>Siswa</th>
                    <th style={th}>Login</th>
                    <th style={th}>Materi</th>
                    <th style={th}>Video</th>
                    <th style={th}>Game</th>
                    <th style={th}>Bank Soal</th>
                    <th style={th}>Misi Inti</th>
                    <th style={th}>CBT</th>
                    <th style={th}>Completion</th>
                  </tr>
                </thead>
                <tbody>
                  {statistik.baris.map((r) => (
                    <tr key={r.id}>
                      <td style={td}>
                        <div style={{ fontWeight: 700 }}>{r.nama}</div>
                        <div style={{ fontSize: 12, color: '#8A6A3E' }}>{r.kelas}</div>
                      </td>
                      <td style={td}>
                        <div style={{ fontWeight: 700 }}>{r.login} kali</div>
                        <div style={{ fontSize: 12, color: '#8A6A3E' }}>
                          {r.loginTerakhir ? `Terakhir ${formatTanggal(r.loginTerakhir, true)}` : 'Belum tercatat'}
                        </div>
                      </td>
                      <td style={td}>
                        <div style={{ fontWeight: 700 }}>{r.tampilanMateri} akses</div>
                        <div style={{ fontSize: 12, color: '#8A6A3E' }}>{r.modulSelesai}/{MODUL.length} modul dibuka</div>
                      </td>
                      <td style={td}>
                        <div style={{ fontWeight: 700 }}>{formatDurasi(r.videoDetik)}</div>
                        <div style={{ fontSize: 12, color: '#8A6A3E' }}>Total waktu tayang</div>
                      </td>
                      {['game_petualangan', 'bank_soal', 'simulasi_drag_drop', 'cbt'].map((tipe) => (
                        <td key={tipe} style={td}>
                          {r.skor[tipe].length > 0 ? (
                            <>
                              <div style={{ fontWeight: 700 }}>{r.skorRata[tipe]}%</div>
                              <div style={{ fontSize: 12, color: '#8A6A3E' }}>{r.skor[tipe].length} percobaan</div>
                            </>
                          ) : (
                            <span style={{ color: '#B29A7A' }}>-</span>
                          )}
                        </td>
                      ))}
                      <td style={td}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ flex: 1, minWidth: 70, height: 8, borderRadius: 999, background: '#F0E2CD', overflow: 'hidden' }}>
                            <div style={{ width: `${r.completion}%`, height: '100%', background: r.completion >= 80 ? '#2E8B57' : r.completion >= 50 ? '#D98324' : '#C0504D' }} />
                          </div>
                          <span style={{ fontWeight: 800, fontSize: 13 }}>{r.completion}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p style={{ margin: '10px 0 0 0', fontSize: 13, color: '#7A5A30', lineHeight: 1.7 }}>
              Completion dihitung dari modul yang pernah dibuka ditambah modul penilaian yang sudah dikerjakan
              ({Object.values(LABEL_AKTIVITAS).join(', ')}). Durasi video dihitung selama tab pembelajaran aktif karena
              pemutar video eksternal tidak mengirimkan event pemutaran.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
