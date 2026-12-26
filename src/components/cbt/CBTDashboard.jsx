import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ClipboardList, Timer, Target, Play, RefreshCw, History, CalendarDays,
  School, Trophy, Info, AlertTriangle, ArrowRight, CheckCircle2, XCircle,
  Repeat, ShieldCheck, Award, Clock,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import { sound } from '../../lib/sound'
import { formatTanggal, phaseOf, pesanErrorCbt, statusLabel, ASSESSMENT_STATUS } from '../../lib/cbt'
import Molie from '../Molie'
import CBTPrepare from './CBTPrepare'
import CBTExam from './CBTExam'
import CBTResult from './CBTResult'

const FASE_STYLE = {
  active: { label: 'Sedang Berlangsung', bg: '#E2F8EC', color: '#257A52', border: '#B8E8CC' },
  upcoming: { label: 'Belum Dimulai', bg: '#E9F5FF', color: '#1F6FA3', border: '#B9DFF7' },
  ended: { label: 'Waktu Berakhir', bg: '#FFE3E0', color: '#A63A3A', border: '#FFB8B0' },
}

function badgeUntuk(assessment, phase) {
  if (assessment.status === 'draft') {
    return { label: 'Draft', bg: '#F3EAE0', color: '#7A5A30', border: '#E4D5C0' }
  }
  if (assessment.status === 'closed') {
    return { label: 'Ditutup', bg: '#FFE3E0', color: '#A63A3A', border: '#FFB8B0' }
  }
  return FASE_STYLE[phase] || FASE_STYLE.active
}

export default function CBTDashboard({ studentId }) {
  const { profile } = useAuth()
  const uid = studentId || profile?.id
  const [assessments, setAssessments] = useState([])
  const [attempts, setAttempts] = useState([])
  const [classInfo, setClassInfo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attemptsWarning, setAttemptsWarning] = useState('')
  const [view, setView] = useState('list')
  const [selectedId, setSelectedId] = useState(null)
  const [startError, setStartError] = useState('')
  const [starting, setStarting] = useState(false)
  const [examPayload, setExamPayload] = useState(null)
  const [result, setResult] = useState(null)
  const [autoSubmitted, setAutoSubmitted] = useState(false)
  const [busyId, setBusyId] = useState(null)

  const resumeCheckedRef = useRef(false)
  const storageKey = uid ? `portal-bumi-cbt-active-${uid}` : null

  const simpanPenanda = useCallback((attemptId, assessmentId) => {
    if (!storageKey) return
    try { localStorage.setItem(storageKey, JSON.stringify({ attemptId, assessmentId })) } catch { /* penyimpanan lokal tidak tersedia */ }
  }, [storageKey])

  const hapusPenanda = useCallback(() => {
    if (!storageKey) return
    try { localStorage.removeItem(storageKey) } catch { /* abaikan */ }
  }, [storageKey])

  const bacaPenanda = useCallback(() => {
    if (!storageKey) return null
    try {
      const mentah = localStorage.getItem(storageKey)
      return mentah ? JSON.parse(mentah) : null
    } catch {
      return null
    }
  }, [storageKey])

  const muatData = useCallback(async () => {
    if (!uid) {
      setLoading(false)
      setError('Sesi siswa tidak ditemukan. Silakan masuk kembali.')
      return
    }
    setLoading(true)
    setError('')
    const kelasId = profile?.class_id || null
    const [aRes, tRes, cRes] = await Promise.all([
      supabase
        .from('cbt_assessments')
        .select('id, title, description, class_id, start_at, end_at, duration_minutes, max_attempts, kkm, shuffle_questions, shuffle_options, show_explanation, status, published_at, closed_at, created_at')
        .order('start_at', { ascending: false }),
      supabase
        .from('cbt_attempts')
        .select('id, assessment_id, attempt_number, status, started_at, submitted_at, expires_at, score, passed, total_questions, correct_count, last_saved_at')
        .order('created_at', { ascending: false }),
      kelasId
        ? supabase.from('classes').select('id, class_name, class_code').eq('id', kelasId).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ])
    if (aRes.error) {
      setError(pesanErrorCbt(aRes.error, 'Gagal memuat daftar ujian CBT. Periksa koneksi lalu coba lagi.'))
      setAssessments([])
    } else {
      setAssessments(aRes.data || [])
    }
    if (tRes.error) {
      setAttemptsWarning(pesanErrorCbt(tRes.error, 'Riwayat pengerjaan CBT belum dapat dimuat.'))
      setAttempts([])
    } else {
      setAttemptsWarning('')
      setAttempts(tRes.data || [])
    }
    setClassInfo(cRes?.data || null)
    setLoading(false)
  }, [uid, profile?.class_id])

  useEffect(() => { muatData() }, [muatData])

  const bukaHasil = useCallback(async (attemptId, { auto = false } = {}) => {
    setBusyId(attemptId)
    setError('')
    const { data, error: err } = await supabase.rpc('cbt_get_result', { p_attempt_id: attemptId })
    setBusyId(null)
    if (err || !data?.ok) {
      setError(err ? pesanErrorCbt(err, 'Gagal memuat hasil ujian.') : (data?.error || 'Hasil ujian tidak dapat dimuat.'))
      return false
    }
    setResult(data.result)
    setAutoSubmitted(Boolean(auto))
    setExamPayload(null)
    setSelectedId(null)
    setView('result')
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return true
  }, [])

  const bukaAttempt = useCallback(async (attemptId) => {
    setBusyId(attemptId)
    setError('')
    const { data, error: err } = await supabase.rpc('cbt_get_attempt', { p_attempt_id: attemptId })
    setBusyId(null)
    if (err || !data?.ok) {
      hapusPenanda()
      setError(err ? pesanErrorCbt(err, 'Gagal melanjutkan ujian.') : (data?.error || 'Ujian tidak dapat dilanjutkan.'))
      muatData()
      return
    }
    if (data.attempt.status === 'in_progress') {
      simpanPenanda(data.attempt.id, data.attempt.assessment_id)
      setExamPayload(data)
      setSelectedId(data.attempt.assessment_id)
      setResult(null)
      setView('exam')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      hapusPenanda()
      await bukaHasil(attemptId, { auto: true })
    }
  }, [hapusPenanda, simpanPenanda, bukaHasil, muatData])

  // Pulihkan ujian yang sedang berlangsung setelah halaman dimuat ulang.
  useEffect(() => {
    if (loading || resumeCheckedRef.current) return
    resumeCheckedRef.current = true
    const tersimpan = bacaPenanda()
    if (!tersimpan?.attemptId) return
    const masihBerjalan = attempts.some((a) => a.id === tersimpan.attemptId && a.status === 'in_progress')
    if (masihBerjalan) bukaAttempt(tersimpan.attemptId)
    else hapusPenanda()
  }, [loading, attempts, bacaPenanda, bukaAttempt, hapusPenanda])

  const mulaiUjian = async (assessment) => {
    if (!assessment) return
    setStarting(true)
    setStartError('')
    const { data, error: err } = await supabase.rpc('cbt_start_attempt', { p_assessment_id: assessment.id })
    setStarting(false)
    if (err) {
      setStartError(pesanErrorCbt(err, 'Gagal memulai ujian. Periksa koneksi lalu coba lagi.'))
      sound.error()
      return
    }
    if (!data?.ok) {
      if (data?.code === 'expired' && data.attempt_id) {
        hapusPenanda()
        await bukaHasil(data.attempt_id, { auto: true })
        return
      }
      setStartError(data?.error || 'Ujian belum dapat dimulai.')
      sound.error()
      if (['no_attempts', 'ended', 'not_published', 'not_started'].includes(data?.code)) muatData()
      return
    }
    if (data.attempt.status === 'in_progress') {
      simpanPenanda(data.attempt.id, data.attempt.assessment_id)
      setExamPayload(data)
      setSelectedId(assessment.id)
      setStartError('')
      setView('exam')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      sound.click()
    } else {
      hapusPenanda()
      await bukaHasil(data.attempt.id, { auto: true })
    }
  }

  const handleSubmitted = useCallback((hasil, { auto } = {}) => {
    hapusPenanda()
    setExamPayload(null)
    setResult(hasil)
    setAutoSubmitted(Boolean(auto))
    setSelectedId(null)
    setStartError('')
    setView('result')
    setBusyId(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    muatData()
  }, [hapusPenanda, muatData])

  const attemptsByAssessment = useMemo(() => {
    const peta = new Map()
    for (const a of attempts) {
      if (!peta.has(a.assessment_id)) peta.set(a.assessment_id, [])
      peta.get(a.assessment_id).push(a)
    }
    for (const daftar of peta.values()) daftar.sort((x, y) => y.attempt_number - x.attempt_number)
    return peta
  }, [attempts])

  const judulUjian = useMemo(() => {
    const peta = new Map(assessments.map((a) => [a.id, a.title]))
    for (const a of attempts) if (!peta.has(a.assessment_id)) peta.set(a.assessment_id, 'Ujian CBT')
    return peta
  }, [assessments, attempts])

  const selectedAssessment = assessments.find((a) => a.id === selectedId) || null

  if (view === 'exam' && examPayload) {
    return <CBTExam payload={examPayload} onSubmitted={handleSubmitted} />
  }

  if (view === 'result' && result) {
    const retryAssessment = assessments.find((a) => a.id === result.assessment_id) || null
    const attemptsLama = attempts.filter((a) => a.assessment_id === result.assessment_id).length
    const terpakai = Math.max(attemptsLama, Number(result.attempt_number) || 0, 1)
    const bisaUlang = Boolean(retryAssessment)
      && phaseOf(retryAssessment) === 'active'
      && terpakai < (retryAssessment.max_attempts || 1)
    return (
      <CBTResult
        result={result}
        autoSubmitted={autoSubmitted}
        onBack={() => { sound.back(); setView('list'); setResult(null); setAutoSubmitted(false); setSelectedId(null); muatData() }}
        onRetry={bisaUlang ? () => {
          sound.click()
          setStartError('')
          setSelectedId(retryAssessment.id)
          setResult(null)
          setView('prepare')
          window.scrollTo({ top: 0, behavior: 'smooth' })
        } : undefined}
      />
    )
  }

  if (view === 'prepare' && selectedAssessment) {
    const daftar = attemptsByAssessment.get(selectedAssessment.id) || []
    const nilaiSelesai = daftar.filter((a) => a.status === 'submitted' && typeof a.score === 'number').map((a) => a.score)
    return (
      <CBTPrepare
        assessment={selectedAssessment}
        attemptsUsed={daftar.length}
        bestScore={nilaiSelesai.length ? Math.max(...nilaiSelesai) : undefined}
        starting={starting}
        error={startError}
        onStart={() => mulaiUjian(selectedAssessment)}
        onCancel={() => { sound.back(); setSelectedId(null); setStartError(''); setView('list') }}
      />
    )
  }

  if (loading) {
    return (
      <div className="card-surface" style={{ padding: 28, display: 'flex', alignItems: 'center', gap: 12, color: '#7A5A30', fontWeight: 600 }}>
        <RefreshCw size={20} className="spin-slow" /> Memuat Ujian CBT...
      </div>
    )
  }

  const now = Date.now()
  const kelasIdSiswa = profile?.class_id || null
  const jumlahAktif = assessments.filter((a) => phaseOf(a, now) === 'active').length
  const jumlahSelesai = attempts.filter((a) => a.status === 'submitted').length
  const attemptsBerurutan = [...attempts].sort((a, b) => {
    const wa = new Date(a.submitted_at || a.started_at || 0).getTime()
    const wb = new Date(b.submitted_at || b.started_at || 0).getTime()
    return wb - wa
  })

  const tombolAksi = (assessment, phase, daftar) => {
    const berjalan = daftar.find((a) => a.status === 'in_progress')
    if (berjalan) {
      return {
        label: busyId === berjalan.id ? 'Memuat...' : 'Lanjutkan Ujian',
        icon: Play,
        tone: 'lanjut',
        onClick: () => bukaAttempt(berjalan.id),
        disabled: busyId === berjalan.id,
      }
    }
    const selesai = daftar.filter((a) => a.status === 'submitted')
    const kelasCocok = Boolean(kelasIdSiswa) && assessment.class_id === kelasIdSiswa
    const sisa = (assessment.max_attempts || 1) - daftar.length
    if (phase === 'active' && kelasCocok && sisa > 0) {
      return {
        label: daftar.length > 0 ? 'Ulangi Ujian' : 'Mulai Ujian',
        icon: Play,
        tone: 'mulai',
        onClick: () => {
          sound.click()
          setStartError('')
          setSelectedId(assessment.id)
          setResult(null)
          setView('prepare')
          window.scrollTo({ top: 0, behavior: 'smooth' })
        },
        disabled: false,
      }
    }
    if (selesai.length > 0) {
      const terbaru = selesai[0]
      return {
        label: busyId === terbaru.id ? 'Memuat...' : 'Lihat Hasil',
        icon: Trophy,
        tone: 'hasil',
        onClick: () => bukaHasil(terbaru.id),
        disabled: busyId === terbaru.id,
      }
    }
    let label = 'Belum Dimulai'
    if (phase === 'ended' || assessment.status === 'closed') label = 'Ujian Ditutup'
    else if (phase === 'active' && !kelasCocok) label = 'Bukan Kelasmu'
    else if (phase === 'active' && sisa <= 0) label = 'Kesempatan Habis'
    return { label, icon: AlertTriangle, tone: 'nonaktif', onClick: () => {}, disabled: true }
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <section className="card-surface bs-hero" style={{ padding: 24 }}>
        <div style={{ minWidth: 0 }}>
          <p className="label-pill" style={{ margin: '0 0 10px 0', fontSize: 12 }}>
            <ClipboardList size={14} /> Computer Based Test
          </p>
          <h2 style={{ margin: '0 0 8px 0', fontSize: 28, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', lineHeight: 1.2 }}>
            Ujian CBT Struktur Lapisan Bumi
          </h2>
          <p style={{ margin: '0 0 16px 0', color: '#7A5A30', lineHeight: 1.8, maxWidth: 700 }}>
            Ujian akhir terdiri atas 40 soal pilihan ganda dari empat subtopik. Kerjakan hanya ujian yang sudah dipublikasikan guru untuk kelasmu, dengan waktu yang sudah ditentukan.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <span className="chip" style={{ fontSize: 13 }}><School size={15} /> {classInfo?.class_name ? `Kelas ${classInfo.class_name}` : 'Belum punya kelas'}</span>
            <span className="chip" style={{ fontSize: 13 }}><Clock size={15} /> {jumlahAktif} ujian sedang berlangsung</span>
            <span className="chip" style={{ fontSize: 13 }}><History size={15} /> {jumlahSelesai} percobaan selesai</span>
          </div>
        </div>
        <div className="bs-hero-molie" aria-hidden="true">
          <div className="bob"><Molie size={104} /></div>
        </div>
      </section>

      {!kelasIdSiswa && (
        <div className="notice-warning" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <Info size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong style={{ display: 'block', marginBottom: 2 }}>Kamu belum terdaftar di kelas mana pun</strong>
            <span>Minta kode kelas kepada guru, lalu masukkan kode tersebut di halaman Profil atau halaman utama siswa. Setelah terdaftar, ujian CBT untuk kelasmu akan muncul di sini.</span>
          </div>
        </div>
      )}

      {error && (
        <div className="notice-error" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <AlertTriangle size={20} style={{ flexShrink: 0 }} />
          <span style={{ flex: 1, minWidth: 220 }}>{error}</span>
          <button type="button" className="btn-secondary" style={{ padding: '8px 14px', fontSize: 13, minHeight: 40 }} onClick={() => { sound.click(); muatData() }}>
            <RefreshCw size={15} /> Coba Lagi
          </button>
        </div>
      )}

      {attemptsWarning && !error && (
        <div className="notice-warning" style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{attemptsWarning}</span>
        </div>
      )}

      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: '0 0 4px 0', fontSize: 22, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={21} /> Daftar Ujian Kelasmu
            </h3>
            <p style={{ margin: 0, color: '#7A5A30', fontSize: 14 }}>Hanya ujian berstatus Dipublikasikan yang dapat dikerjakan.</p>
          </div>
          <button type="button" className="btn-secondary" style={{ padding: '9px 14px', fontSize: 13, minHeight: 42 }} onClick={() => { sound.click(); muatData() }}>
            <RefreshCw size={15} /> Muat Ulang
          </button>
        </div>

        {assessments.length === 0 ? (
          <div className="card-cream" style={{ padding: 24, display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <span style={{ width: 44, height: 44, borderRadius: 14, background: '#F5EDFF', color: '#6B34B8', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <ClipboardList size={22} />
            </span>
            <div>
              <h4 style={{ margin: '0 0 6px 0', fontSize: 20, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Belum ada ujian CBT untukmu</h4>
              <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.8 }}>
                Ujian CBT akan muncul setelah guru membuat ujian untuk kelasmu dan menekan tombol Dipublikasikan. Sementara menunggu, kamu bisa berlatih di menu Bank Soal.
              </p>
            </div>
          </div>
        ) : (
          <div className="cbt-assessment-grid">
            {assessments.map((assessment) => {
              const phase = phaseOf(assessment, now)
              const badge = badgeUntuk(assessment, phase)
              const daftar = attemptsByAssessment.get(assessment.id) || []
              const selesai = daftar.filter((a) => a.status === 'submitted' && typeof a.score === 'number')
              const berjalan = daftar.find((a) => a.status === 'in_progress')
              const bestScore = selesai.length ? Math.max(...selesai.map((a) => a.score)) : null
              const pernahLulus = selesai.some((a) => a.passed)
              const sisa = Math.max(0, (assessment.max_attempts || 1) - daftar.length)
              const aksi = tombolAksi(assessment, phase, daftar)
              const Icon = aksi.icon
              const toneStyle = aksi.tone === 'mulai'
                ? { background: '#3C9AD9', boxShadow: '0 5px 0 #1F6FA3' }
                : aksi.tone === 'lanjut'
                  ? { background: '#FF8C42', boxShadow: '0 5px 0 #B5541A' }
                  : aksi.tone === 'hasil'
                    ? { background: '#4CC38A', boxShadow: '0 5px 0 #339E6C' }
                    : undefined
              return (
                <article key={assessment.id} className="card-surface cbt-assessment-card animate-in" style={{ padding: 20, borderTop: `6px solid ${badge.color}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start', marginBottom: 10, flexWrap: 'wrap' }}>
                    <span style={{ padding: '6px 11px', borderRadius: 999, fontSize: 12, fontWeight: 800, background: badge.bg, color: badge.color, border: `2px solid ${badge.border}` }}>
                      {badge.label}
                    </span>
                    {berjalan && (
                      <span style={{ padding: '6px 11px', borderRadius: 999, fontSize: 12, fontWeight: 800, background: '#FFF1E4', color: '#B5541A', border: '2px solid #FFD3AE', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Timer size={13} /> Sedang dikerjakan
                      </span>
                    )}
                  </div>

                  <h4 style={{ margin: '0 0 6px 0', fontSize: 21, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', lineHeight: 1.3 }}>
                    {assessment.title}
                  </h4>
                  <p style={{ margin: '0 0 14px 0', color: '#7A5A30', fontSize: 14, lineHeight: 1.7 }}>
                    {assessment.description || 'Ujian akhir Struktur Lapisan Bumi untuk siswa kelas yang ditentukan.'}
                  </p>

                  <div className="cbt-meta-grid" style={{ marginBottom: 14 }}>
                    <span><Timer size={15} /> {assessment.duration_minutes} menit</span>
                    <span><ClipboardList size={15} /> 40 soal</span>
                    <span><Target size={15} /> KKM {assessment.kkm}</span>
                    <span><Repeat size={15} /> {daftar.length} / {assessment.max_attempts} percobaan</span>
                  </div>

                  <div style={{ display: 'grid', gap: 6, fontSize: 13, color: '#5B4326', marginBottom: 14 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CalendarDays size={15} style={{ flexShrink: 0 }} /> Mulai: {formatTanggal(assessment.start_at)}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CalendarDays size={15} style={{ flexShrink: 0 }} /> Selesai: {formatTanggal(assessment.end_at)}
                    </span>
                  </div>

                  {selesai.length > 0 && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                      <span style={{ padding: '6px 11px', borderRadius: 12, fontSize: 13, fontWeight: 800, background: pernahLulus ? '#E2F8EC' : '#FFE3E0', color: pernahLulus ? '#257A52' : '#A63A3A', border: `2px solid ${pernahLulus ? '#B8E8CC' : '#FFB8B0'}`, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        {pernahLulus ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                        {pernahLulus ? 'Sudah LULUS' : 'Belum LULUS'}
                      </span>
                      <span style={{ padding: '6px 11px', borderRadius: 12, fontSize: 13, fontWeight: 800, background: '#F5EDFF', color: '#6B34B8', border: '2px solid #D9C2F7', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Award size={14} /> Nilai terbaik: {bestScore}
                      </span>
                    </div>
                  )}

                  {assessment.status === 'draft' ? (
                    <p style={{ margin: 0, fontSize: 13, color: '#8A6A3E', fontStyle: 'italic' }}>Ujian masih disiapkan guru.</p>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ width: '100%', minHeight: 48, padding: '11px 18px', fontSize: 15, ...toneStyle }}
                        onClick={aksi.onClick}
                        disabled={aksi.disabled}
                      >
                        {busyId && aksi.disabled ? <RefreshCw size={17} className="spin-slow" /> : <Icon size={17} />}
                        {aksi.label}
                        {!aksi.disabled && aksi.tone !== 'hasil' && <ArrowRight size={17} />}
                      </button>
                      {aksi.tone === 'nonaktif' && phase === 'active' && sisa <= 0 && (
                        <p style={{ margin: '10px 0 0 0', fontSize: 13, color: '#8A6A3E', lineHeight: 1.7 }}>
                          Kesempatan sudah habis. Kamu tetap dapat membuka nilai pada riwayat di bawah.
                        </p>
                      )}
                      {phase === 'upcoming' && (
                        <p style={{ margin: '10px 0 0 0', fontSize: 13, color: '#8A6A3E', lineHeight: 1.7 }}>
                          Tombol mulai aktif saat waktu ujian tiba.
                        </p>
                      )}
                    </>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>

      <section className="card-surface" style={{ padding: 22 }}>
        <div style={{ marginBottom: 12 }}>
          <h3 style={{ margin: '0 0 4px 0', fontSize: 21, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', display: 'flex', alignItems: 'center', gap: 8 }}>
            <History size={20} /> Riwayat Ujian CBT
          </h3>
          <p style={{ margin: 0, color: '#7A5A30', fontSize: 14 }}>
            Semua percobaan ujian yang pernah kamu kerjakan tersimpan di sini.
          </p>
        </div>

        {attemptsBerurutan.length === 0 ? (
          <div style={{ padding: '18px 16px', borderRadius: 16, background: '#FFFBF0', border: '2px dashed #E4D5C0', color: '#7A5A30', textAlign: 'center' }}>
            Belum ada riwayat ujian CBT. Riwayat akan muncul setelah kamu mengerjakan ujian.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {attemptsBerurutan.map((item) => {
              const selesai = item.status === 'submitted'
              const lulus = Boolean(item.passed)
              return (
                <div key={item.id} className="bs-history-row" style={{ flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <p style={{ margin: 0, fontWeight: 700, color: '#4A2C00', fontSize: 15 }}>
                      {judulUjian.get(item.assessment_id) || 'Ujian CBT'}
                    </p>
                    <p style={{ margin: '2px 0 0 0', fontSize: 13, color: '#7A5A30' }}>
                      Percobaan ke-{item.attempt_number} - {formatTanggal(item.submitted_at || item.started_at)}
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, flexWrap: 'wrap' }}>
                    {selesai ? (
                      <>
                        <span style={{ padding: '5px 10px', borderRadius: 999, fontSize: 12, fontWeight: 800, background: lulus ? '#E2F8EC' : '#FFE3E0', color: lulus ? '#257A52' : '#A63A3A', border: `2px solid ${lulus ? '#B8E8CC' : '#FFB8B0'}` }}>
                          {lulus ? 'LULUS' : 'BELUM LULUS'}
                        </span>
                        <span style={{ minWidth: 48, textAlign: 'center', fontFamily: 'Fredoka, sans-serif', fontWeight: 700, fontSize: 21, color: lulus ? '#257A52' : '#A63A3A' }}>
                          {item.score ?? 0}
                        </span>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '8px 14px', fontSize: 13, minHeight: 40 }}
                          onClick={() => { sound.click(); bukaHasil(item.id) }}
                          disabled={busyId === item.id}
                        >
                          {busyId === item.id ? <RefreshCw size={15} className="spin-slow" /> : <Trophy size={15} />} Lihat Hasil
                        </button>
                      </>
                    ) : (
                      <>
                        <span style={{ padding: '5px 10px', borderRadius: 999, fontSize: 12, fontWeight: 800, background: '#FFF3D6', color: '#946200', border: '2px solid #F3D48E' }}>
                          Sedang berlangsung
                        </span>
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ padding: '8px 16px', fontSize: 13, minHeight: 40, background: '#FF8C42', boxShadow: '0 4px 0 #B5541A' }}
                          onClick={() => { sound.click(); bukaAttempt(item.id) }}
                          disabled={busyId === item.id}
                        >
                          {busyId === item.id ? <RefreshCw size={15} className="spin-slow" /> : <Play size={15} />} Lanjutkan
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
