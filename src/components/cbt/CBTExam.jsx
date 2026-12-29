import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Flag, ChevronLeft, ChevronRight, Send, Clock, Save, RefreshCw, AlertTriangle, CheckCircle2, Timer, ShieldCheck } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { sound } from '../../lib/sound'
import { formatDurasi, pesanErrorCbt } from '../../lib/cbt'
import Modal from '../Modal'

const HURUF = ['A', 'B', 'C', 'D']

function jamSekarang(iso) {
  const d = iso ? new Date(iso) : new Date()
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(d)
}

export default function CBTExam({ payload, onSubmitted }) {
  const { attempt, assessment } = payload
  const questions = payload.questions || []
  const total = questions.length

  const [answers, setAnswers] = useState(() => {
    const awal = {}
    for (const q of questions) {
      const a = payload.answers?.[q.id]
      awal[q.id] = { selected_answer: a?.selected_answer || null, is_flagged: Boolean(a?.is_flagged) }
    }
    return awal
  })
  const [current, setCurrent] = useState(0)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [saveStatus, setSaveStatus] = useState({ state: 'idle', at: attempt.last_saved_at || null, message: '' })

  const deadlineRef = useRef(Date.now() + Math.max(0, Number(attempt.remaining_seconds) || 0) * 1000)
  const overlayRef = useRef(null)
  const sisaAwal = Math.max(0, Math.ceil(Number(attempt.remaining_seconds) || 0))
  const [sisaDetik, setSisaDetik] = useState(sisaAwal)
  const [waktuHabis, setWaktuHabis] = useState(sisaAwal <= 0)
  const waktuHabisRef = useRef(sisaAwal <= 0)
  const submittingRef = useRef(false)
  const saveChainRef = useRef(Promise.resolve())
  const pendingRef = useRef(0)

  useEffect(() => {
    const baru = Math.max(0, Number(attempt.remaining_seconds) || 0)
    deadlineRef.current = Date.now() + baru * 1000
    setSisaDetik(Math.ceil(baru))
    const habis = baru <= 0
    waktuHabisRef.current = habis
    setWaktuHabis(habis)
  }, [attempt.id])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  const akhiriUjian = useCallback(async (auto = false) => {
    if (submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    setSubmitError('')
    setConfirmOpen(false)
    try { await saveChainRef.current } catch { /* lanjutkan pengumpulan */ }
    const { data, error } = await supabase.rpc('cbt_submit_attempt', { p_attempt_id: attempt.id })
    if (error || !data?.ok) {
      submittingRef.current = false
      setSubmitting(false)
      setSubmitError(error
        ? pesanErrorCbt(error, 'Gagal mengumpulkan jawaban. Periksa koneksi lalu coba lagi.')
        : (data?.error || 'Gagal mengumpulkan jawaban. Coba lagi.'))
      return
    }
    sound.success()
    onSubmitted(data.result, { auto })
  }, [attempt.id, onSubmitted])

  const simpanJawaban = useCallback((questionId, selectedAnswer, isFlagged) => {
    if (submittingRef.current) return
    pendingRef.current += 1
    setSaveStatus({ state: 'saving', at: null, message: '' })
    saveChainRef.current = saveChainRef.current.then(async () => {
      // Jawaban yang sudah masuk antrean tetap disimpan meskipun pengumpulan sedang berjalan,
      // karena akhiriUjian menunggu seluruh rantai ini selesai sebelum memanggil cbt_submit_attempt.
      const { data, error } = await supabase.rpc('cbt_save_answer', {
        p_attempt_id: attempt.id,
        p_question_id: questionId,
        p_selected_answer: selectedAnswer ?? null,
        p_is_flagged: Boolean(isFlagged),
      })
      pendingRef.current = Math.max(0, pendingRef.current - 1)
      if (error) {
        setSaveStatus({ state: 'error', at: null, message: 'Gagal menyimpan otomatis. Periksa koneksi.' })
        return
      }
      if (data && data.ok === false) {
        if (data.code === 'expired' || data.code === 'locked') {
          setSaveStatus({ state: 'error', at: null, message: data.error || 'Waktu ujian telah habis.' })
          if (data.code === 'expired' && !waktuHabisRef.current) {
            waktuHabisRef.current = true
            setWaktuHabis(true)
          }
          akhiriUjian(true)
        } else {
          setSaveStatus({ state: 'error', at: null, message: data.error || 'Jawaban gagal disimpan.' })
        }
        return
      }
      if (pendingRef.current === 0) {
        setSaveStatus({ state: 'saved', at: data?.saved_at || new Date().toISOString(), message: '' })
      }
    }).catch(() => {
      pendingRef.current = Math.max(0, pendingRef.current - 1)
      setSaveStatus({ state: 'error', at: null, message: 'Gagal menyimpan otomatis. Periksa koneksi.' })
    })
  }, [attempt.id, akhiriUjian])

  useEffect(() => {
    const tick = () => {
      const sisa = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000))
      setSisaDetik(sisa)
      if (sisa <= 0 && !waktuHabisRef.current) {
        waktuHabisRef.current = true
        setWaktuHabis(true)
      }
    }
    tick()
    const id = setInterval(tick, 500)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (!waktuHabis) return
    akhiriUjian(true)
  }, [waktuHabis, akhiriUjian])

  useEffect(() => {
    if (!waktuHabis || !submitError || submitting) return undefined
    const id = setTimeout(() => {
      if (waktuHabisRef.current && !submittingRef.current) akhiriUjian(true)
    }, 5000)
    return () => clearTimeout(id)
  }, [waktuHabis, submitError, submitting, akhiriUjian])

  const soal = total > 0 ? questions[Math.min(current, total - 1)] : null
  const jawabanSoal = soal ? (answers[soal.id] || { selected_answer: null, is_flagged: false }) : null
  const jumlahTerjawab = questions.filter((q) => answers[q.id]?.selected_answer).length
  const jumlahDitandai = questions.filter((q) => answers[q.id]?.is_flagged).length
  const belumDijawab = total - jumlahTerjawab
  const terkunci = submitting || waktuHabis
  const mendesak = sisaDetik <= 300
  const kritis = sisaDetik <= 60

  const pilihOpsi = (key) => {
    if (!soal || terkunci) return
    const flag = Boolean(answers[soal.id]?.is_flagged)
    setAnswers((prev) => ({ ...prev, [soal.id]: { selected_answer: key, is_flagged: flag } }))
    simpanJawaban(soal.id, key, flag)
  }

  const ubahTanda = () => {
    if (!soal || terkunci) return
    const sekarang = answers[soal.id] || { selected_answer: null, is_flagged: false }
    const flagBaru = !sekarang.is_flagged
    setAnswers((prev) => ({ ...prev, [soal.id]: { ...sekarang, is_flagged: flagBaru } }))
    simpanJawaban(soal.id, sekarang.selected_answer, flagBaru)
  }

  const pindah = (next) => {
    if (next < 0 || next >= total) return
    sound.back()
    setCurrent(next)
    overlayRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (!soal) {
    return createPortal(
      <div className="cbt-exam-overlay" role="dialog" aria-modal="true" aria-label="Lembar ujian CBT">
        <div className="card-surface" style={{ maxWidth: 480, margin: '18vh auto 0', padding: 24, textAlign: 'center' }}>
          <h2 style={{ margin: '0 0 8px 0', fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Soal ujian tidak dapat dimuat</h2>
          <p style={{ margin: 0, color: '#7A5A30' }}>Silakan muat ulang halaman untuk melanjutkan ujian.</p>
        </div>
      </div>,
      document.body
    )
  }

  return createPortal(
    <div ref={overlayRef} className="cbt-exam-overlay" role="dialog" aria-modal="true" aria-label={`Lembar ujian CBT ${assessment.title}`}>
      <header className="cbt-exam-header">
        <div className="cbt-exam-header-inner">
          <div style={{ minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: 12, fontWeight: 800, color: '#6B34B8', textTransform: 'uppercase', letterSpacing: '.04em' }}>
              Ujian CBT - Percobaan ke-{attempt.attempt_number}
            </p>
            <h1 className="cbt-exam-title" title={assessment.title}>{assessment.title}</h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <div className={`cbt-save-pill ${saveStatus.state}`} aria-live="polite">
              {saveStatus.state === 'saving' && (<><RefreshCw size={15} className="spin-slow" /> Menyimpan...</>)}
              {saveStatus.state === 'saved' && (<><CheckCircle2 size={15} /> Tersimpan {jamSekarang(saveStatus.at)}</>)}
              {saveStatus.state === 'error' && (
                <>
                  <AlertTriangle size={15} />
                  <span>{saveStatus.message}</span>
                  <button type="button" onClick={() => simpanJawaban(soal.id, jawabanSoal.selected_answer, jawabanSoal.is_flagged)} disabled={terkunci}>Coba lagi</button>
                </>
              )}
              {saveStatus.state === 'idle' && (<><Save size={15} /> Siap menyimpan otomatis</>)}
            </div>
            <div className={`cbt-timer${kritis ? ' kritis' : mendesak ? ' mendesak' : ''}`} role="timer" aria-label={`Sisa waktu ${formatDurasi(sisaDetik)}`}>
              <Timer size={21} />
              <div>
                <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', lineHeight: 1 }}>Sisa Waktu</div>
                <div style={{ fontSize: 25, fontFamily: 'Fredoka, sans-serif', fontWeight: 700, lineHeight: 1.1 }}>{formatDurasi(sisaDetik)}</div>
              </div>
            </div>
          </div>
        </div>
        <div style={{ marginTop: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12, fontWeight: 700, color: '#7A5A30', marginBottom: 5, flexWrap: 'wrap' }}>
            <span>Terjawab {jumlahTerjawab} dari {total} soal</span>
            <span>Ditandai ragu-ragu: {jumlahDitandai}</span>
          </div>
          <div className="bs-progress-track" style={{ height: 8 }}>
            <div className="bs-progress-fill" style={{ width: `${total ? Math.round((jumlahTerjawab / total) * 100) : 0}%`, background: 'linear-gradient(90deg, #3C9AD9, #9B5DE5)' }} />
          </div>
        </div>
      </header>

      <main className="cbt-exam-body">
        {waktuHabis && (
          <div className="notice-warning" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Clock size={18} />
            <span style={{ flex: 1, minWidth: 220 }}>
              Waktu ujian habis. Jawabanmu sedang dikumpulkan otomatis{submitting ? '...' : '.'}
            </span>
            {submitError && (
              <button type="button" className="btn-secondary" style={{ padding: '8px 14px', fontSize: 13, minHeight: 40 }} onClick={() => akhiriUjian(true)} disabled={submitting}>
                <RefreshCw size={15} /> Coba Kumpulkan Lagi
              </button>
            )}
          </div>
        )}
        {submitError && !waktuHabis && (
          <div className="notice-error" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <AlertTriangle size={18} />
            <span style={{ flex: 1, minWidth: 220 }}>{submitError}</span>
            <button type="button" className="btn-secondary" style={{ padding: '8px 14px', fontSize: 13, minHeight: 40 }} onClick={() => akhiriUjian(false)} disabled={submitting}>
              <RefreshCw size={15} /> Coba Kumpulkan Lagi
            </button>
          </div>
        )}

        <div className="cbt-exam-layout">
          <section style={{ display: 'grid', gap: 14, minWidth: 0 }}>
            <article className="card-surface animate-in" key={soal.id} style={{ padding: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', marginBottom: 14, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', minWidth: 0, flex: 1 }}>
                  <span style={{ minWidth: 44, height: 44, borderRadius: 14, background: 'linear-gradient(180deg, #5DB6EC 0%, #3C9AD9 100%)', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 18, fontFamily: 'Fredoka, sans-serif', boxShadow: '0 4px 0 #1F6FA3', flexShrink: 0 }}>
                    {current + 1}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: '0 0 4px 0', fontSize: 12, fontWeight: 800, color: '#1F6FA3' }}>
                      Soal {current + 1} dari {total} - {soal.sub_topic}
                    </p>
                    <p style={{ margin: 0, color: '#4A2C00', lineHeight: 1.8, fontSize: 18, fontWeight: 600 }}>{soal.question_text}</p>
                  </div>
                </div>
                <button
                  type="button"
                  className={`cbt-flag-btn${jawabanSoal.is_flagged ? ' active' : ''}`}
                  onClick={ubahTanda}
                  disabled={terkunci}
                  aria-pressed={jawabanSoal.is_flagged}
                >
                  <Flag size={17} fill={jawabanSoal.is_flagged ? 'currentColor' : 'none'} />
                  {jawabanSoal.is_flagged ? 'Ditandai ragu-ragu' : 'Tandai ragu-ragu'}
                </button>
              </div>

              <div role="radiogroup" aria-label={`Pilihan jawaban soal ${current + 1}`} style={{ display: 'grid', gap: 10 }}>
                {(soal.option_order?.length ? soal.option_order : HURUF)
                  .filter((key) => Boolean(soal.options?.[key]))
                  .map((key, idx) => {
                    const teks = soal.options[key]
                    const labelTampil = HURUF[idx] || key
                    const dipilih = jawabanSoal.selected_answer === key
                    return (
                      <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={dipilih}
                        className={`cbt-option${dipilih ? ' selected' : ''}`}
                        onClick={() => pilihOpsi(key)}
                        disabled={terkunci}
                      >
                        <span className="cbt-option-letter">{labelTampil}</span>
                        <span style={{ flex: 1, lineHeight: 1.7, fontWeight: 500, color: '#4A2C00' }}>{teks}</span>
                        {dipilih && <CheckCircle2 size={20} style={{ color: '#1F6FA3', flexShrink: 0 }} />}
                      </button>
                    )
                  })}
              </div>

              <p style={{ margin: '14px 0 0 0', fontSize: 13, color: '#8A6A3E', display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={15} /> Jawabanmu langsung disimpan ke server. Kunci jawaban ditampilkan setelah ujian selesai jika diizinkan guru.
              </p>
            </article>

            <div className="card-cream" style={{ padding: 16, display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn-secondary" style={{ minHeight: 46, padding: '10px 18px', fontSize: 15 }} onClick={() => pindah(current - 1)} disabled={current === 0 || submitting}>
                <ChevronLeft size={18} /> Sebelumnya
              </button>
              {current < total - 1 ? (
                <button type="button" className="btn-primary" style={{ minHeight: 46, padding: '10px 20px', fontSize: 15, background: '#3C9AD9', boxShadow: '0 5px 0 #1F6FA3' }} onClick={() => pindah(current + 1)} disabled={submitting}>
                  Selanjutnya <ChevronRight size={18} />
                </button>
              ) : (
                <button type="button" className="btn-primary" style={{ minHeight: 46, padding: '10px 20px', fontSize: 15 }} onClick={() => { sound.click(); setConfirmOpen(true) }} disabled={terkunci}>
                  <Send size={17} /> Selesai & Kumpulkan
                </button>
              )}
            </div>
          </section>

          <aside className="card-surface cbt-exam-side" style={{ padding: 18 }}>
            <h2 style={{ margin: '0 0 4px 0', fontSize: 18, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={18} /> Navigasi Soal
            </h2>
            <p style={{ margin: '0 0 12px 0', fontSize: 13, color: '#7A5A30' }}>Klik nomor untuk berpindah ke soal tersebut.</p>
            <div className="cbt-nav-grid">
              {questions.map((q, idx) => {
                const a = answers[q.id] || {}
                const dijawab = Boolean(a.selected_answer)
                const ditandai = Boolean(a.is_flagged)
                const aktif = idx === current
                const statusTeks = ditandai ? 'ditandai ragu-ragu' : dijawab ? 'sudah dijawab' : 'belum dijawab'
                return (
                  <button
                    key={q.id}
                    type="button"
                    className={`cbt-nav-btn${dijawab ? ' answered' : ''}${ditandai ? ' flagged' : ''}${aktif ? ' active' : ''}`}
                    aria-label={`Soal ${idx + 1}, ${statusTeks}${aktif ? ', sedang dibuka' : ''}`}
                    aria-current={aktif ? 'true' : undefined}
                    onClick={() => pindah(idx)}
                    disabled={submitting}
                  >
                    {idx + 1}
                  </button>
                )
              })}
            </div>
            <div className="cbt-legend-grid">
              <span><i className="cbt-legend" style={{ background: '#FFFFFF', border: '2px solid #D8C9B6' }} /> Belum dijawab</span>
              <span><i className="cbt-legend" style={{ background: '#3C9AD9', border: '2px solid #1F6FA3' }} /> Sudah dijawab</span>
              <span><i className="cbt-legend" style={{ background: '#FFD93D', border: '2px solid #C79A00' }} /> Ditandai ragu-ragu</span>
              <span><i className="cbt-legend" style={{ background: '#FFFFFF', border: '3px solid #4A2C00' }} /> Soal aktif</span>
            </div>
            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%', marginTop: 14, minHeight: 48, padding: '11px 18px', fontSize: 16 }}
              onClick={() => { sound.click(); setConfirmOpen(true) }}
              disabled={terkunci}
            >
              <Send size={17} /> {submitting ? 'Mengumpulkan...' : 'Kumpulkan Jawaban'}
            </button>
            <p style={{ margin: '10px 0 0 0', fontSize: 12, color: '#8A6A3E', lineHeight: 1.7 }}>
              Setelah dikumpulkan, jawaban tidak dapat diubah lagi. Jika waktu habis, sistem mengumpulkan otomatis.
            </p>
          </aside>
        </div>
      </main>

      <Modal
        open={confirmOpen}
        onClose={() => { if (!submitting) setConfirmOpen(false) }}
        title="Kumpulkan jawaban ujian?"
        subtitle="Konfirmasi Akhir"
        maxWidth={480}
        footer={(
          <>
            <button type="button" className="btn-secondary" onClick={() => { sound.back(); setConfirmOpen(false) }} disabled={submitting}>
              Periksa Lagi
            </button>
            <button type="button" className="btn-primary" onClick={() => akhiriUjian(false)} disabled={submitting}>
              {submitting ? <RefreshCw size={18} className="spin-slow" /> : <Send size={17} />}
              {submitting ? 'Mengumpulkan...' : 'Ya, Kumpulkan Jawaban'}
            </button>
          </>
        )}
      >
        <div className="cbt-confirm-stats">
          <div><span>Terjawab</span><strong style={{ color: '#1F6FA3' }}>{jumlahTerjawab}</strong></div>
          <div><span>Belum dijawab</span><strong style={{ color: belumDijawab ? '#A63A3A' : '#257A52' }}>{belumDijawab}</strong></div>
          <div><span>Ditandai</span><strong style={{ color: '#946200' }}>{jumlahDitandai}</strong></div>
        </div>
        {belumDijawab > 0 ? (
          <div style={{ marginTop: 14, display: 'flex', gap: 10, alignItems: 'flex-start', padding: 14, borderRadius: 16, background: '#FFF3D6', border: '2px solid #F3D48E', color: '#7A5200' }}>
            <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
            <p style={{ margin: 0, lineHeight: 1.75, fontWeight: 600 }}>
              Masih ada <strong>{belumDijawab}</strong> soal yang belum dijawab. Soal kosong akan dihitung salah. Kamu masih bisa kembali untuk memeriksanya.
            </p>
          </div>
        ) : (
          <div style={{ marginTop: 14, display: 'flex', gap: 10, alignItems: 'center', padding: 14, borderRadius: 16, background: '#E2F8EC', border: '2px solid #B8E8CC', color: '#257A52', fontWeight: 600 }}>
            <CheckCircle2 size={20} style={{ flexShrink: 0 }} />
            Semua soal sudah dijawab. Periksa kembali jika masih ada yang ditandai ragu-ragu.
          </div>
        )}
        <p style={{ margin: '12px 0 0 0', fontSize: 13, color: '#7A5A30', lineHeight: 1.75 }}>
          Setelah dikumpulkan, jawabanmu dikunci dan dinilai di server. Nilai serta status LULUS atau BELUM LULUS akan langsung ditampilkan.
        </p>
      </Modal>
    </div>,
    document.body
  )
}
