import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import {
  Trophy, Users, CheckCircle2, XCircle, Award, TrendingUp, TrendingDown,
  RefreshCw, Search, Download, FileSpreadsheet, ChevronDown, ChevronUp,
  Eye, AlertTriangle, Info, CalendarDays, Target, BarChart3, History,
  ArrowUpDown, ArrowUp, ArrowDown, ListChecks, Flag, Clock,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { sound } from '../../lib/sound'
import {
  formatTanggal, hitungStatistik, distribusiNilai, unduhCsv, unduhExcel, pesanErrorCbt,
} from '../../lib/cbt'
import Modal from '../Modal'

const HURUF = ['A', 'B', 'C', 'D']

function kunciBaris(attempt) {
  return `${attempt.assessment_id}:${attempt.student_id}`
}

function tanggalKe(attempt) {
  return new Date(attempt?.submitted_at || attempt?.started_at || 0).getTime() || 0
}

function stempelTanggal() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}

export default function CBTResults({ teacherId, initialAssessmentId = null }) {
  const [assessments, setAssessments] = useState([])
  const [assessmentMeta, setAssessmentMeta] = useState({})
  const [attempts, setAttempts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [warning, setWarning] = useState('')

  const [filterExam, setFilterExam] = useState(initialAssessmentId || 'semua')
  const [filterClass, setFilterClass] = useState('semua')
  const [filterStatus, setFilterStatus] = useState('semua')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('tanggal')
  const [sortDir, setSortDir] = useState('desc')

  const [expandedKey, setExpandedKey] = useState(null)

  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [detailResult, setDetailResult] = useState(null)

  const muatData = useCallback(async () => {
    if (!teacherId) return
    setLoading(true)
    setError('')
    setWarning('')

    const { data: daftar, error: errUjian } = await supabase
      .from('cbt_assessments')
      .select('id, title, class_id, kkm, status, start_at, end_at, max_attempts, created_at')
      .eq('teacher_id', teacherId)
      .order('created_at', { ascending: false })

    if (errUjian) {
      setError(pesanErrorCbt(errUjian, 'Gagal memuat daftar ujian CBT. Periksa koneksi lalu coba lagi.'))
      console.error('Gagal memuat ujian untuk hasil:', errUjian.message)
      setAssessments([])
      setAttempts([])
      setAssessmentMeta({})
      setLoading(false)
      return
    }

    const daftarUjian = daftar || []
    setAssessments(daftarUjian)

    if (daftarUjian.length === 0) {
      setAttempts([])
      setAssessmentMeta({})
      setLoading(false)
      return
    }

    const hasil = await Promise.all(daftarUjian.map(async (ujian) => {
      const { data, error: errRpc } = await supabase.rpc('cbt_teacher_results', { p_assessment_id: ujian.id })
      if (errRpc) {
        return { id: ujian.id, error: pesanErrorCbt(errRpc, 'Hasil ujian gagal dimuat.') }
      }
      if (!data?.ok) {
        return { id: ujian.id, error: data?.error || 'Hasil ujian gagal dimuat.' }
      }
      return {
        id: ujian.id,
        title: ujian.title,
        meta: data.assessment || null,
        attempts: (data.attempts || []).map((a) => ({
          ...a,
          assessment_title: ujian.title,
        })),
      }
    }))

    const metaBaru = {}
    const kumpulanAttempts = []
    const galat = []
    for (const item of hasil) {
      if (item.error) {
        galat.push(item.error)
        continue
      }
      metaBaru[item.id] = item.meta
      kumpulanAttempts.push(...item.attempts)
    }

    setAssessmentMeta(metaBaru)
    setAttempts(kumpulanAttempts)

    if (galat.length === daftarUjian.length) {
      setError(galat[0] || 'Hasil ujian gagal dimuat.')
    } else if (galat.length > 0) {
      setWarning('Sebagian hasil ujian belum dapat dimuat. Data yang tampil mungkin belum lengkap.')
      console.error('Sebagian hasil CBT gagal dimuat:', galat)
    }

    setLoading(false)
  }, [teacherId])

  useEffect(() => { muatData() }, [muatData])

  useEffect(() => {
    if (!initialAssessmentId) return
    setFilterExam(initialAssessmentId)
  }, [initialAssessmentId])

  useEffect(() => {
    if (loading) return
    if (filterExam !== 'semua' && !assessments.some((a) => a.id === filterExam)) {
      setFilterExam('semua')
    }
  }, [loading, assessments, filterExam])

  const kelasOptions = useMemo(() => {
    const map = new Map()
    for (const a of assessments) {
      const nama = assessmentMeta[a.id]?.class_name || '-'
      if (!map.has(a.class_id)) map.set(a.class_id, nama)
    }
    return [...map.entries()].map(([id, nama]) => ({ id, nama }))
  }, [assessments, assessmentMeta])

  const kelasByExam = useMemo(() => {
    const map = new Map()
    for (const a of assessments) map.set(a.id, a.class_id)
    return map
  }, [assessments])

  const namaKelasBaris = useCallback((row) => {
    const meta = assessmentMeta[row.assessment_id]
    if (meta?.class_name) return meta.class_name
    if (row.class_name && row.class_name !== '-') return row.class_name
    return '-'
  }, [assessmentMeta])

  const attemptsByKey = useMemo(() => {
    const map = new Map()
    for (const a of attempts) {
      const key = kunciBaris(a)
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(a)
    }
    for (const daftar of map.values()) {
      daftar.sort((x, y) => (y.attempt_number || 0) - (x.attempt_number || 0))
    }
    return map
  }, [attempts])

  const semuaBaris = useMemo(() => {
    const terbaik = new Map()
    for (const a of attempts) {
      if (a.status !== 'submitted' || typeof a.score !== 'number') continue
      const key = kunciBaris(a)
      const lama = terbaik.get(key)
      if (
        !lama
        || a.score > lama.score
        || (a.score === lama.score && tanggalKe(a) > tanggalKe(lama))
      ) {
        terbaik.set(key, a)
      }
    }
    const baris = []
    for (const [key, best] of terbaik.entries()) {
      const riwayat = attemptsByKey.get(key) || [best]
      baris.push({
        ...best,
        key,
        class_name_tampil: namaKelasBaris(best),
        riwayat,
        jumlahPercobaan: riwayat.length,
        adaBerjalan: riwayat.some((r) => r.status === 'in_progress'),
      })
    }
    return baris
  }, [attempts, attemptsByKey, namaKelasBaris])

  const barisDasar = useMemo(() => {
    const kata = search.trim().toLowerCase()
    return semuaBaris.filter((row) => {
      if (filterExam !== 'semua' && row.assessment_id !== filterExam) return false
      if (filterClass !== 'semua' && kelasByExam.get(row.assessment_id) !== filterClass) return false
      if (kata) {
        const teks = `${row.student_name || ''} ${row.class_name_tampil || ''} ${row.assessment_title || ''}`.toLowerCase()
        if (!teks.includes(kata)) return false
      }
      return true
    })
  }, [semuaBaris, filterExam, filterClass, search, kelasByExam])

  const ujianTerpilih = useMemo(
    () => (filterExam === 'semua' ? null : assessments.find((a) => a.id === filterExam) || null),
    [assessments, filterExam]
  )

  const statistik = useMemo(() => {
    const fallbackKkm = ujianTerpilih?.kkm ?? 75
    const derived = barisDasar.map((row) => ({ ...row, student_id: row.key }))
    return hitungStatistik(derived, fallbackKkm)
  }, [barisDasar, ujianTerpilih])

  const distribusi = useMemo(() => {
    const derived = barisDasar.map((row) => ({ ...row, student_id: row.key }))
    return distribusiNilai(derived)
  }, [barisDasar])

  const maxDistribusi = useMemo(
    () => Math.max(1, ...distribusi.map((d) => d.count)),
    [distribusi]
  )

  const barisTampil = useMemo(() => {
    let rows = barisDasar
    if (filterStatus === 'lulus') rows = rows.filter((r) => r.passed === true)
    if (filterStatus === 'belum') rows = rows.filter((r) => r.passed !== true)
    const arah = sortDir === 'asc' ? 1 : -1
    return [...rows].sort((x, y) => {
      if (sortBy === 'nama') {
        return arah * (x.student_name || '').localeCompare(y.student_name || '', 'id')
      }
      if (sortBy === 'nilai') {
        return arah * ((x.score ?? 0) - (y.score ?? 0))
      }
      if (sortBy === 'kelas') {
        return arah * (x.class_name_tampil || '').localeCompare(y.class_name_tampil || '', 'id')
      }
      return arah * (tanggalKe(x) - tanggalKe(y))
    })
  }, [barisDasar, filterStatus, sortBy, sortDir])

  const adaFilter = filterExam !== 'semua' || filterClass !== 'semua' || filterStatus !== 'semua' || search.trim() !== ''

  const resetFilter = () => {
    sound.back()
    setFilterExam('semua')
    setFilterClass('semua')
    setFilterStatus('semua')
    setSearch('')
    setSortBy('tanggal')
    setSortDir('desc')
  }

  const ubahUrut = (kolom) => {
    sound.click()
    if (sortBy === kolom) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortBy(kolom)
    if (kolom === 'nama' || kolom === 'kelas') setSortDir('asc')
    else setSortDir('desc')
  }

  const ikonUrut = (kolom) => {
    if (sortBy !== kolom) return <ArrowUpDown size={14} style={{ opacity: 0.55 }} />
    return sortDir === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
  }

  const bukaDetail = async (attemptId) => {
    sound.click()
    setDetailOpen(true)
    setDetailLoading(true)
    setDetailError('')
    setDetailResult(null)
    const { data, error: err } = await supabase.rpc('cbt_get_result', { p_attempt_id: attemptId })
    setDetailLoading(false)
    if (err || !data?.ok) {
      if (err) console.error('Gagal memuat detail hasil:', err.message)
      setDetailError(pesanErrorCbt(err, data?.error || 'Detail hasil ujian gagal dimuat. Coba lagi.'))
      return
    }
    setDetailResult(data.result)
  }

  const tutupDetail = () => {
    if (detailLoading) return
    setDetailOpen(false)
    setDetailResult(null)
    setDetailError('')
  }

  const judulEkspor = ujianTerpilih
    ? `Hasil Ujian CBT - ${ujianTerpilih.title}`
    : 'Hasil Ujian CBT - Semua Ujian'

  const siapkanEkspor = () => barisTampil.map((row, idx) => [
    idx + 1,
    row.student_name || '-',
    row.class_name_tampil || '-',
    row.assessment_title || '-',
    row.score ?? 0,
    row.kkm ?? '-',
    row.passed ? 'LULUS' : 'BELUM LULUS',
    formatTanggal(row.submitted_at, false),
  ])

  const eksporCsv = () => {
    if (barisTampil.length === 0) return
    sound.click()
    const headers = ['No', 'Nama Siswa', 'Kelas', 'Ujian', 'Nilai', 'KKM', 'Status', 'Tanggal']
    unduhCsv(`hasil-cbt-${stempelTanggal()}`, headers, siapkanEkspor())
  }

  const eksporExcel = () => {
    if (barisTampil.length === 0) return
    sound.click()
    const headers = ['No', 'Nama Siswa', 'Kelas', 'Ujian', 'Nilai', 'KKM', 'Status', 'Tanggal']
    unduhExcel(`hasil-cbt-${stempelTanggal()}`, headers, siapkanEkspor(), judulEkspor)
  }

  const kartuStat = [
    { label: 'Total Peserta', nilai: statistik.totalParticipants, sub: `${statistik.totalAttempts} percobaan selesai`, icon: Users, warna: '#6B34B8', bg: '#F5EDFF', border: '#D9C2F7' },
    { label: 'Lulus', nilai: statistik.lulus, sub: 'mencapai KKM', icon: CheckCircle2, warna: '#257A52', bg: '#E8F8F0', border: '#B7E8CC' },
    { label: 'Belum Lulus', nilai: statistik.belumLulus, sub: 'di bawah KKM', icon: XCircle, warna: '#A63A3A', bg: '#FFE3E0', border: '#FFB8B0' },
    { label: 'Rata-rata', nilai: Number(statistik.avg || 0).toLocaleString('id-ID', { maximumFractionDigits: 1 }), sub: 'nilai terbaik siswa', icon: Award, warna: '#1F6FA3', bg: '#E9F5FF', border: '#B9DFF7' },
    { label: 'Tertinggi', nilai: statistik.highest, sub: 'nilai maksimal', icon: TrendingUp, warna: '#257A52', bg: '#E8F8F0', border: '#B7E8CC' },
    { label: 'Terendah', nilai: statistik.lowest, sub: 'nilai minimal', icon: TrendingDown, warna: '#B5541A', bg: '#FFF1E4', border: '#FFD3AE' },
    { label: 'Ketuntasan', nilai: `${statistik.passPercent}%`, sub: `${statistik.lulus} dari ${statistik.totalParticipants} peserta`, icon: Target, warna: '#7048B6', bg: '#F5EDFF', border: '#D9C2F7' },
  ]

  const thStyle = {
    textAlign: 'left', padding: '12px 14px', fontSize: 12.5, fontWeight: 800,
    color: '#6B4A22', textTransform: 'uppercase', letterSpacing: '.03em', whiteSpace: 'nowrap',
  }
  const tdStyle = { padding: '12px 14px', fontSize: 14, color: '#5B4326', verticalAlign: 'middle' }

  const tombolUrut = (kolom, label) => (
    <button
      type="button"
      onClick={() => ubahUrut(kolom)}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5, background: 'none', border: 'none',
        padding: 0, cursor: 'pointer', font: 'inherit', color: 'inherit', textTransform: 'inherit',
        letterSpacing: 'inherit', fontWeight: 800,
      }}
      title={`Urutkan berdasarkan ${label.toLowerCase()}`}
    >
      {label} {ikonUrut(kolom)}
    </button>
  )

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <section className="card-surface" style={{ padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0 }}>
            <p className="label-pill" style={{ margin: '0 0 10px 0', fontSize: 12 }}>
              <Trophy size={14} /> Hasil Ujian CBT
            </p>
            <h2 style={{ margin: '0 0 6px 0', fontSize: 25, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', lineHeight: 1.25 }}>
              Hasil Ujian Siswa
            </h2>
            <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.8, maxWidth: 720 }}>
              Pantau nilai, status kelulusan berdasarkan KKM, dan riwayat percobaan siswa. Nilai CBT dihitung di server dari jawaban yang tersimpan.
            </p>
          </div>
          <button type="button" className="btn-secondary" style={{ padding: '10px 15px', fontSize: 14, minHeight: 44 }} onClick={() => { sound.click(); muatData() }} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'spin-slow' : undefined} /> Muat Ulang
          </button>
        </div>

        {warning && !error && (
          <div className="notice-warning" style={{ marginTop: 14, display: 'flex', gap: 9, alignItems: 'flex-start' }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{warning}</span>
          </div>
        )}
        {error && (
          <div className="notice-error" style={{ marginTop: 14, display: 'flex', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span style={{ flex: 1, minWidth: 220 }}>{error}</span>
            <button type="button" className="btn-secondary" style={{ padding: '7px 12px', fontSize: 13, minHeight: 38 }} onClick={() => { sound.click(); muatData() }}>
              Coba Lagi
            </button>
          </div>
        )}
      </section>

      {loading ? (
        <div className="card-surface" style={{ padding: 28, display: 'flex', alignItems: 'center', gap: 12, color: '#7A5A30', fontWeight: 600 }}>
          <RefreshCw size={20} className="spin-slow" /> Memuat hasil ujian CBT...
        </div>
      ) : assessments.length === 0 && !error ? (
        <div className="card-cream" style={{ padding: 24, display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <span style={{ width: 46, height: 46, borderRadius: 14, background: '#F5EDFF', color: '#6B34B8', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <ListChecks size={23} />
          </span>
          <div>
            <h3 style={{ margin: '0 0 6px 0', fontSize: 20, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Belum ada ujian CBT</h3>
            <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.8 }}>
              Hasil ujian akan muncul di sini setelah kamu membuat ujian di tab Manajemen Ujian CBT dan mempublikasikannya kepada siswa.
            </p>
          </div>
        </div>
      ) : assessments.length > 0 && (
        <>
          <section className="card-surface" style={{ padding: 22 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
              {kartuStat.map((k) => {
                const Icon = k.icon
                return (
                  <div key={k.label} style={{ padding: '13px 14px', borderRadius: 17, background: k.bg, border: `2px solid ${k.border}`, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 800, color: k.warna, textTransform: 'uppercase', letterSpacing: '.03em' }}>
                      <Icon size={14} /> {k.label}
                    </div>
                    <div style={{ fontFamily: 'Fredoka, sans-serif', fontSize: 28, lineHeight: 1.2, color: '#4A2C00', marginTop: 3 }}>{k.nilai}</div>
                    <div style={{ fontSize: 12, color: '#7A5A30', fontWeight: 600 }}>{k.sub}</div>
                  </div>
                )
              })}
            </div>
            <p style={{ margin: '10px 0 0 0', fontSize: 12.5, color: '#8A6A3E', lineHeight: 1.7 }}>
              Statistik dihitung dari nilai terbaik setiap siswa per ujian, mengikuti filter ujian, kelas, dan pencarian. Filter status hanya berlaku pada tabel.
            </p>
          </section>

          <div className="cbt-results-grid">
            <section className="card-surface" style={{ padding: 22 }}>
              <h3 style={{ margin: '0 0 4px 0', fontSize: 20, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', display: 'flex', alignItems: 'center', gap: 8 }}>
                <BarChart3 size={19} /> Grafik Distribusi Nilai
              </h3>
              <p style={{ margin: '0 0 14px 0', color: '#7A5A30', fontSize: 13.5 }}>
                Sebaran nilai terbaik siswa pada rentang nilai 0 sampai 100.
              </p>
              {statistik.totalParticipants === 0 ? (
                <div style={{ padding: '18px 14px', borderRadius: 14, background: '#FFFBF0', border: '2px dashed #E4D5C0', color: '#7A5A30', textAlign: 'center', fontSize: 14 }}>
                  Belum ada nilai siswa untuk ditampilkan pada grafik.
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 11 }}>
                  {distribusi.map((d) => {
                    const persen = Math.round((d.count / maxDistribusi) * 100)
                    return (
                      <div key={d.label} style={{ display: 'grid', gridTemplateColumns: '62px minmax(0, 1fr) 34px', gap: 10, alignItems: 'center' }}>
                        <span style={{ fontSize: 13, fontWeight: 800, color: '#5B4326' }}>{d.label}</span>
                        <div style={{ height: 22, borderRadius: 999, background: '#F0E2CD', overflow: 'hidden' }}>
                          <div style={{
                            width: `${persen}%`, height: '100%', borderRadius: 999,
                            background: 'linear-gradient(90deg, #9B5DE5 0%, #4CC38A 100%)',
                            transition: 'width .3s ease', minWidth: d.count > 0 ? 16 : 0,
                          }} />
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 800, color: '#4A2C00', textAlign: 'right' }}>{d.count}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            <section className="card-surface" style={{ padding: 22 }}>
              <h3 style={{ margin: '0 0 12px 0', fontSize: 20, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Info size={19} /> Ringkasan Ujian
              </h3>
              <div style={{ display: 'grid', gap: 9 }}>
                <div style={{ padding: '11px 13px', borderRadius: 14, background: '#FFFBF0', border: '2px solid #F0E2CD' }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#8A6A3E', textTransform: 'uppercase', letterSpacing: '.03em' }}>Ujian Terpilih</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#4A2C00', marginTop: 2 }}>{ujianTerpilih ? ujianTerpilih.title : 'Semua Ujian CBT'}</div>
                </div>
                <div style={{ padding: '11px 13px', borderRadius: 14, background: '#FFFBF0', border: '2px solid #F0E2CD' }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#8A6A3E', textTransform: 'uppercase', letterSpacing: '.03em' }}>KKM Berlaku</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#4A2C00', marginTop: 2 }}>
                    {ujianTerpilih ? ujianTerpilih.kkm : 'Mengikuti KKM setiap ujian'}
                  </div>
                </div>
                <div style={{ padding: '11px 13px', borderRadius: 14, background: '#FFFBF0', border: '2px solid #F0E2CD' }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#8A6A3E', textTransform: 'uppercase', letterSpacing: '.03em' }}>Baris Ditampilkan</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#4A2C00', marginTop: 2 }}>{barisTampil.length} dari {semuaBaris.length} peserta</div>
                </div>
              </div>
            </section>
          </div>

          <section className="card-surface" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: '0 0 4px 0', fontSize: 21, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Tabel Hasil Ujian</h3>
                <p style={{ margin: 0, color: '#7A5A30', fontSize: 13.5 }}>
                  Setiap baris menampilkan nilai terbaik siswa. Klik Riwayat untuk melihat seluruh percobaan dan detail jawaban.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn-secondary" style={{ padding: '9px 13px', fontSize: 13, minHeight: 42 }} onClick={eksporCsv} disabled={barisTampil.length === 0}>
                  <Download size={15} /> Ekspor CSV
                </button>
                <button type="button" className="btn-secondary" style={{ padding: '9px 13px', fontSize: 13, minHeight: 42 }} onClick={eksporExcel} disabled={barisTampil.length === 0}>
                  <FileSpreadsheet size={15} /> Ekspor Excel
                </button>
              </div>
            </div>

            <div className="cbt-filter-grid">
              <div>
                <label htmlFor="filterUjianCbt" className="cbt-filter-label">Ujian</label>
                <select id="filterUjianCbt" className="input-field" value={filterExam} onChange={(e) => { sound.click(); setFilterExam(e.target.value) }}>
                  <option value="semua">Semua Ujian</option>
                  {assessments.map((a) => (
                    <option key={a.id} value={a.id}>{a.title}{a.status === 'draft' ? ' (Draft)' : ''}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="filterKelasCbt" className="cbt-filter-label">Kelas</label>
                <select id="filterKelasCbt" className="input-field" value={filterClass} onChange={(e) => { sound.click(); setFilterClass(e.target.value) }}>
                  <option value="semua">Semua Kelas</option>
                  {kelasOptions.map((k) => (
                    <option key={k.id} value={k.id}>{k.nama}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="filterStatusCbt" className="cbt-filter-label">Status</label>
                <select id="filterStatusCbt" className="input-field" value={filterStatus} onChange={(e) => { sound.click(); setFilterStatus(e.target.value) }}>
                  <option value="semua">Semua Status</option>
                  <option value="lulus">LULUS</option>
                  <option value="belum">BELUM LULUS</option>
                </select>
              </div>
              <div>
                <label htmlFor="cariSiswaCbt" className="cbt-filter-label">Cari siswa</label>
                <div style={{ position: 'relative' }}>
                  <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#A58A68', pointerEvents: 'none' }} />
                  <input
                    id="cariSiswaCbt"
                    className="input-field"
                    style={{ paddingLeft: 36 }}
                    placeholder="Nama siswa, kelas, atau ujian..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {adaFilter && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
                <button type="button" className="btn-ghost" style={{ padding: '6px 10px', fontSize: 13, color: '#7A5A30' }} onClick={resetFilter}>
                  Reset Semua Filter
                </button>
              </div>
            )}

            {barisTampil.length === 0 ? (
              <div style={{ marginTop: 14, padding: '22px 16px', borderRadius: 16, background: '#FFFBF0', border: '2px dashed #E4D5C0', color: '#7A5A30', textAlign: 'center', display: 'grid', justifyItems: 'center', gap: 8 }}>
                <Info size={24} />
                <div>
                  <strong style={{ display: 'block', color: '#4A2C00', marginBottom: 2 }}>
                    {semuaBaris.length === 0 ? 'Belum ada siswa yang mengumpulkan ujian' : 'Tidak ada hasil yang cocok dengan filter'}
                  </strong>
                  <span>
                    {semuaBaris.length === 0
                      ? 'Hasil akan muncul setelah siswa mengerjakan dan mengumpulkan ujian yang sudah dipublikasikan.'
                      : 'Coba ubah filter ujian, kelas, status, atau kata pencarian.'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="cbt-table-wrap" style={{ marginTop: 14 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 900 }}>
                  <thead>
                    <tr style={{ background: '#FFF8ED' }}>
                      <th style={{ ...thStyle, width: 52 }}>No</th>
                      <th style={thStyle}>{tombolUrut('nama', 'Nama Siswa')}</th>
                      <th style={thStyle}>{tombolUrut('kelas', 'Kelas')}</th>
                      <th style={thStyle}>{tombolUrut('nilai', 'Nilai')}</th>
                      <th style={thStyle}>KKM</th>
                      <th style={thStyle}>Status</th>
                      <th style={thStyle}>{tombolUrut('tanggal', 'Tanggal')}</th>
                      <th style={{ ...thStyle, textAlign: 'right' }}>Riwayat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {barisTampil.map((row, idx) => {
                      const lulus = row.passed === true
                      const terbuka = expandedKey === row.key
                      const ujian = assessments.find((a) => a.id === row.assessment_id)
                      return (
                        <Fragment key={row.key}>
                          <tr style={{ borderTop: '2px solid #F0E2CD', background: idx % 2 === 0 ? '#FFFFFF' : '#FFFDF8' }}>
                            <td style={{ ...tdStyle, fontWeight: 700, color: '#8A6A3E' }}>{idx + 1}</td>
                            <td style={tdStyle}>
                              <div style={{ fontWeight: 700, color: '#4A2C00', fontSize: 15 }}>{row.student_name || 'Tanpa nama'}</div>
                              <div style={{ fontSize: 12.5, color: '#8A6A3E', marginTop: 2 }}>
                                {filterExam === 'semua' && row.assessment_title ? `${row.assessment_title} - ` : ''}Percobaan ke-{row.attempt_number}
                                {ujian?.status === 'draft' ? ' (Draft)' : ''}
                              </div>
                            </td>
                            <td style={tdStyle}>{row.class_name_tampil || '-'}</td>
                            <td style={{ ...tdStyle, fontFamily: 'Fredoka, sans-serif', fontSize: 21, fontWeight: 700, color: lulus ? '#257A52' : '#A63A3A' }}>
                              {row.score ?? 0}
                            </td>
                            <td style={{ ...tdStyle, fontWeight: 700 }}>{row.kkm ?? '-'}</td>
                            <td style={tdStyle}>
                              <span style={{
                                display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 999,
                                fontSize: 12, fontWeight: 800, whiteSpace: 'nowrap',
                                background: lulus ? '#E2F8EC' : '#FFE3E0',
                                color: lulus ? '#257A52' : '#A63A3A',
                                border: `2px solid ${lulus ? '#B8E8CC' : '#FFB8B0'}`,
                              }}>
                                {lulus ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                                {lulus ? 'LULUS' : 'BELUM LULUS'}
                              </span>
                            </td>
                            <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{formatTanggal(row.submitted_at)}</td>
                            <td style={{ ...tdStyle, textAlign: 'right' }}>
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{ padding: '7px 11px', fontSize: 12.5, minHeight: 38 }}
                                onClick={() => { sound.click(); setExpandedKey(terbuka ? null : row.key) }}
                                aria-expanded={terbuka}
                              >
                                <History size={14} /> {row.jumlahPercobaan}
                                {terbuka ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                              </button>
                            </td>
                          </tr>
                          {terbuka && (
                            <tr style={{ background: '#FFFBF0' }}>
                              <td colSpan={8} style={{ padding: '4px 16px 18px' }}>
                                <div style={{ border: '2px solid #F0E2CD', borderRadius: 16, padding: 14, background: '#FFFFFF' }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
                                    <strong style={{ fontSize: 14, color: '#4A2C00', display: 'flex', alignItems: 'center', gap: 7 }}>
                                      <History size={16} /> Riwayat Percobaan {row.student_name}
                                    </strong>
                                    <span style={{ fontSize: 12.5, color: '#7A5A30', fontWeight: 600 }}>
                                      {row.assessment_title || 'Ujian CBT'}
                                    </span>
                                  </div>
                                  <div style={{ display: 'grid', gap: 8 }}>
                                    {row.riwayat.map((item) => {
                                      const selesai = item.status === 'submitted'
                                      const lulusItem = item.passed === true
                                      return (
                                        <div key={item.id} className="bs-history-row" style={{ flexWrap: 'wrap', background: '#FFFBF0' }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', minWidth: 0 }}>
                                            <span style={{ padding: '5px 10px', borderRadius: 999, fontSize: 12, fontWeight: 800, background: '#F5EDFF', color: '#6B34B8', border: '2px solid #D9C2F7' }}>
                                              Percobaan ke-{item.attempt_number}
                                            </span>
                                            {selesai ? (
                                              <>
                                                <span style={{ fontFamily: 'Fredoka, sans-serif', fontWeight: 700, fontSize: 21, color: lulusItem ? '#257A52' : '#A63A3A' }}>{item.score ?? 0}</span>
                                                <span style={{ padding: '4px 9px', borderRadius: 999, fontSize: 11.5, fontWeight: 800, background: lulusItem ? '#E2F8EC' : '#FFE3E0', color: lulusItem ? '#257A52' : '#A63A3A', border: `2px solid ${lulusItem ? '#B8E8CC' : '#FFB8B0'}` }}>
                                                  {lulusItem ? 'LULUS' : 'BELUM LULUS'}
                                                </span>
                                                <span style={{ fontSize: 13, color: '#7A5A30', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                                  <CalendarDays size={14} /> {formatTanggal(item.submitted_at)}
                                                </span>
                                                {item.correct_count != null && item.total_questions != null && (
                                                  <span style={{ fontSize: 13, color: '#7A5A30' }}>{item.correct_count}/{item.total_questions} benar</span>
                                                )}
                                              </>
                                            ) : (
                                              <>
                                                <span style={{ padding: '4px 9px', borderRadius: 999, fontSize: 11.5, fontWeight: 800, background: '#FFF3D6', color: '#946200', border: '2px solid #F3D48E', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                                  <Clock size={12} /> Sedang mengerjakan
                                                </span>
                                                <span style={{ fontSize: 13, color: '#7A5A30', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                                  <CalendarDays size={14} /> Mulai {formatTanggal(item.started_at)}
                                                </span>
                                              </>
                                            )}
                                          </div>
                                          <button
                                            type="button"
                                            className="btn-secondary"
                                            style={{ padding: '7px 12px', fontSize: 12.5, minHeight: 38 }}
                                            onClick={() => bukaDetail(item.id)}
                                          >
                                            <Eye size={14} /> {selesai ? 'Detail Jawaban' : 'Lihat Jawaban'}
                                          </button>
                                        </div>
                                      )
                                    })}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <Modal
        open={detailOpen}
        onClose={tutupDetail}
        title={detailResult ? `Detail Jawaban - ${detailResult.student_name || 'Siswa'}` : 'Detail Jawaban Siswa'}
        subtitle={detailResult?.title || 'Hasil Ujian CBT'}
        maxWidth={900}
        footer={(
          <button type="button" className="btn-secondary" onClick={tutupDetail} disabled={detailLoading}>
            Tutup
          </button>
        )}
      >
        {detailLoading && (
          <div style={{ padding: '18px 0', display: 'flex', alignItems: 'center', gap: 10, color: '#7A5A30', fontWeight: 600 }}>
            <RefreshCw size={18} className="spin-slow" /> Memuat detail jawaban...
          </div>
        )}
        {!detailLoading && detailError && (
          <div className="notice-error" style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{detailError}</span>
          </div>
        )}
        {!detailLoading && !detailError && detailResult && (
          <div style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="chip" style={{ fontSize: 13 }}><Users size={15} /> {detailResult.student_name || '-'} - {detailResult.class_name || '-'}</span>
              <span className="chip" style={{ fontSize: 13 }}><History size={15} /> Percobaan ke-{detailResult.attempt_number} dari {detailResult.max_attempts}</span>
              <span className="chip" style={{ fontSize: 13 }}><Target size={15} /> KKM {detailResult.kkm}</span>
              <span className="chip" style={{ fontSize: 13 }}><CalendarDays size={15} /> {formatTanggal(detailResult.submitted_at || detailResult.started_at)}</span>
            </div>

            <div className="cbt-result-stats">
              <div>
                <span>Nilai</span>
                <strong style={{ color: detailResult.passed ? '#257A52' : '#A63A3A', fontSize: 24 }}>
                  {detailResult.score ?? '-'}
                </strong>
              </div>
              <div>
                <span>Status</span>
                <strong style={{ color: detailResult.status === 'in_progress' ? '#946200' : (detailResult.passed ? '#257A52' : '#A63A3A') }}>
                  {detailResult.status === 'in_progress' ? 'Sedang mengerjakan' : detailResult.passed ? 'LULUS' : 'BELUM LULUS'}
                </strong>
              </div>
              <div>
                <span>Jawaban benar</span>
                <strong>{detailResult.correct_count ?? 0} / {detailResult.total_questions ?? 0}</strong>
              </div>
            </div>

            {detailResult.status === 'in_progress' && (
              <div className="notice-warning" style={{ display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                <Clock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Siswa masih mengerjakan ujian ini. Nilai dan status di atas belum final sampai siswa mengumpulkan atau waktu ujian berakhir.</span>
              </div>
            )}

            {Array.isArray(detailResult.review) && detailResult.review.length > 0 ? (
              <div style={{ display: 'grid', gap: 12 }}>
                {detailResult.review.map((item, idx) => {
                  const benar = Boolean(item.is_correct)
                  const urutan = item.option_order?.length ? item.option_order : HURUF
                  return (
                    <article key={item.id} style={{ border: `2px solid ${benar ? '#B8E8CC' : '#FFC9C3'}`, borderRadius: 16, padding: 15, background: benar ? '#F6FDF9' : '#FFF8F7' }}>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 8 }}>
                        <span style={{ minWidth: 32, height: 32, borderRadius: 11, background: benar ? '#4CC38A' : '#FF6B5E', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, flexShrink: 0 }}>
                          {item.number || idx + 1}
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ margin: '0 0 3px 0', fontSize: 12, fontWeight: 800, color: '#8A6A3E' }}>
                            {item.sub_topic}
                            {item.is_flagged ? ' - Ditandai siswa' : ''}
                          </p>
                          <p style={{ margin: 0, color: '#4A2C00', lineHeight: 1.7, fontWeight: 600, fontSize: 14.5 }}>{item.question_text}</p>
                        </div>
                        <span style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5, fontWeight: 800, color: benar ? '#257A52' : '#A63A3A' }}>
                          {benar ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                          {benar ? 'Benar' : 'Salah'}
                        </span>
                      </div>

                      <div style={{ display: 'grid', gap: 6 }}>
                        {urutan.map((key) => {
                          const teks = item.options?.[key]
                          if (!teks) return null
                          const kunci = item.correct_answer === key
                          const dipilih = item.selected_answer === key
                          let cls = 'bs-review-option'
                          if (kunci) cls += ' correct'
                          else if (dipilih) cls += ' wrong'
                          return (
                            <div key={key} className={cls} style={{ fontSize: 14, padding: '8px 11px' }}>
                              <strong style={{ minWidth: 18 }}>{key}.</strong>
                              <span style={{ flex: 1 }}>{teks}</span>
                              {kunci && <span style={{ fontSize: 11.5, fontWeight: 800, color: '#257A52', whiteSpace: 'nowrap' }}>Kunci</span>}
                              {dipilih && <span style={{ fontSize: 11.5, fontWeight: 800, color: kunci ? '#257A52' : '#A63A3A', whiteSpace: 'nowrap' }}>Jawaban siswa</span>}
                            </div>
                          )
                        })}
                      </div>

                      <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 12, background: '#FFF8ED', border: '2px solid #F0E2CD' }}>
                        <p style={{ margin: 0, fontSize: 12.5, color: '#7A5A30', fontWeight: 700 }}>
                          {item.selected_answer
                            ? `Jawaban siswa: ${item.selected_answer}. ${item.options?.[item.selected_answer] || ''}`
                            : 'Siswa tidak memilih jawaban pada soal ini.'}
                          {item.is_flagged && (
                            <span style={{ marginLeft: 8, display: 'inline-flex', alignItems: 'center', gap: 4, color: '#946200' }}>
                              <Flag size={12} /> Ditandai ragu
                            </span>
                          )}
                        </p>
                        <p style={{ margin: '5px 0 0 0', fontSize: 13.5, color: '#4A2C00', lineHeight: 1.7 }}>
                          <strong>Pembahasan:</strong> {item.explanation || 'Belum ada pembahasan untuk soal ini.'}
                        </p>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div style={{ padding: '18px 14px', borderRadius: 14, background: '#FFFBF0', border: '2px dashed #E4D5C0', color: '#7A5A30', textAlign: 'center' }}>
                {detailResult.status === 'in_progress'
                  ? 'Belum ada jawaban yang tersimpan untuk percobaan ini.'
                  : 'Tidak ada data jawaban untuk percobaan ini.'}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
