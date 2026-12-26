import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Layers, Thermometer, Waves, ListOrdered, CheckCircle2, Clock, Play,
  RefreshCw, History, Target, Award, BookOpen, AlertTriangle, Info, Sparkles,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { sound } from '../../lib/sound'
import { SUBTOPICS, BANK_TARGET_PER_SUBTOPIC, normalizeSubtopicLabel } from '../../lib/curriculum'
import { formatTanggal } from '../../lib/cbt'
import Molie from '../Molie'
import BankSoalQuiz from './BankSoalQuiz'

const SUBTOPIC_ICONS = {
  susunan: Layers,
  karakteristik: Thermometer,
  pergerakan: Waves,
  identifikasi: ListOrdered,
}

const NILAI_TUNTAS_LATIHAN = 70

function statusLatihan(attempts) {
  if (!attempts.length) {
    return { label: 'Belum dikerjakan', bg: '#F3EAE0', color: '#7A5A30', border: '#E4D5C0' }
  }
  const terbaik = Math.max(...attempts.map((a) => Number(a.score) || 0))
  if (terbaik >= NILAI_TUNTAS_LATIHAN) {
    return { label: 'Tuntas', bg: '#E2F8EC', color: '#257A52', border: '#B8E8CC' }
  }
  return { label: 'Perlu latihan lagi', bg: '#FFF3D6', color: '#946200', border: '#F3D48E' }
}

function subtopikDariRiwayat(item) {
  return normalizeSubtopicLabel(item?.details?.subtopic || '')
}

export default function BankSoalDashboard({ studentId }) {
  const [questions, setQuestions] = useState([])
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [historyWarning, setHistoryWarning] = useState('')
  const [activeSubtopic, setActiveSubtopic] = useState(null)

  const muatRiwayat = useCallback(async () => {
    if (!studentId) return
    const { data, error: err } = await supabase
      .from('student_scores')
      .select('id, score, max_score, details, completed_at')
      .eq('student_id', studentId)
      .eq('activity_type', 'bank_soal')
      .order('completed_at', { ascending: false })
      .limit(20)
    if (err) {
      setHistoryWarning('Riwayat nilai belum dapat dimuat. Nilai terbaru tetap tersimpan saat koneksi pulih.')
      setHistory([])
    } else {
      setHistoryWarning('')
      setHistory(data || [])
    }
  }, [studentId])

  const muatData = useCallback(async () => {
    if (!studentId) {
      setLoading(false)
      setError('Sesi siswa tidak ditemukan. Silakan masuk kembali.')
      return
    }
    setLoading(true)
    setError('')
    const { data, error: err } = await supabase
      .from('questions')
      .select('id, sub_topic, question_text, options, correct_answer, explanation, created_at')
      .eq('category', 'bank_soal')
      .order('created_at', { ascending: true })
    if (err) {
      setError('Gagal memuat soal Bank Soal. Periksa koneksi lalu coba lagi.')
      setQuestions([])
      console.error('Gagal memuat bank_soal:', err.message)
    } else {
      setQuestions(data || [])
    }
    await muatRiwayat()
    setLoading(false)
  }, [studentId, muatRiwayat])

  useEffect(() => { muatData() }, [muatData])

  const perSubtopic = useMemo(() => {
    const peta = Object.fromEntries(SUBTOPICS.map((s) => [s.label, []]))
    for (const q of questions) {
      const kunci = normalizeSubtopicLabel(q.sub_topic)
      if (peta[kunci]) peta[kunci].push(q)
    }
    return peta
  }, [questions])

  const riwayatPerSubtopic = useMemo(() => {
    const peta = Object.fromEntries(SUBTOPICS.map((s) => [s.label, []]))
    for (const item of history) {
      const kunci = subtopikDariRiwayat(item)
      if (peta[kunci]) peta[kunci].push(item)
    }
    return peta
  }, [history])

  const jumlahTuntas = SUBTOPICS.filter((s) => {
    const daftar = riwayatPerSubtopic[s.label]
    return daftar.length > 0 && Math.max(...daftar.map((a) => Number(a.score) || 0)) >= NILAI_TUNTAS_LATIHAN
  }).length

  const mulaiLatihan = (label) => {
    sound.click()
    setActiveSubtopic(label)
  }

  if (activeSubtopic) {
    return (
      <BankSoalQuiz
        studentId={studentId}
        subtopic={activeSubtopic}
        questions={perSubtopic[activeSubtopic] || []}
        onExit={() => {
          setActiveSubtopic(null)
          muatRiwayat()
        }}
      />
    )
  }

  if (loading) {
    return (
      <div className="card-surface" style={{ padding: 28, display: 'flex', alignItems: 'center', gap: 12, color: '#7A5A30', fontWeight: 600 }}>
        <RefreshCw size={20} className="spin-slow" /> Memuat Bank Soal...
      </div>
    )
  }

  if (error) {
    return (
      <div className="card-surface" style={{ padding: 24 }}>
        <p className="notice-error" style={{ margin: '0 0 14px 0' }}>{error}</p>
        <button type="button" className="btn-secondary" onClick={() => { sound.back(); muatData() }}>
          <RefreshCw size={16} /> Coba lagi
        </button>
      </div>
    )
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <section className="card-surface bs-hero" style={{ padding: 24 }}>
        <div style={{ minWidth: 0 }}>
          <p className="label-pill" style={{ margin: '0 0 10px 0', fontSize: 12 }}>
            <BookOpen size={14} /> Latihan Mandiri
          </p>
          <h2 style={{ margin: '0 0 8px 0', fontSize: 28, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', lineHeight: 1.2 }}>
            Bank Soal Struktur Lapisan Bumi
          </h2>
          <p style={{ margin: '0 0 16px 0', color: '#7A5A30', lineHeight: 1.8, maxWidth: 680 }}>
            Pilih satu subtopik, kerjakan 10 soal pilihan ganda tanpa batas waktu, lalu lihat nilai dan pembahasanmu. Kamu boleh mengulang latihan sebanyak yang kamu mau.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <span className="chip" style={{ fontSize: 13 }}><Target size={15} /> {questions.length} soal tersedia</span>
            <span className="chip" style={{ fontSize: 13 }}><CheckCircle2 size={15} /> {jumlahTuntas} dari 4 subtopik tuntas</span>
            <span className="chip" style={{ fontSize: 13 }}><Clock size={15} /> Tanpa batas waktu</span>
          </div>
        </div>
        <div className="bs-hero-molie" aria-hidden="true">
          <div className="bob"><Molie size={104} /></div>
        </div>
      </section>

      {questions.length === 0 ? (
        <div className="card-cream" style={{ padding: 24, display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <Info size={22} style={{ color: '#7A5A30', flexShrink: 0, marginTop: 2 }} />
          <div>
            <h3 style={{ margin: '0 0 6px 0', fontSize: 20, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Soal Bank Soal belum tersedia</h3>
            <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.8 }}>
              Guru dapat menambahkan soal dari menu Bank Soal di Dashboard Guru, atau menjalankan migrasi seed Bank Soal di Supabase. Setelah soal tersedia, kartu subtopik di bawah akan aktif.
            </p>
          </div>
        </div>
      ) : (
        <div className="bs-subtopic-grid">
          {SUBTOPICS.map((sub, idx) => {
            const Icon = SUBTOPIC_ICONS[sub.id] || Layers
            const daftarSoal = perSubtopic[sub.label] || []
            const riwayat = riwayatPerSubtopic[sub.label] || []
            const status = statusLatihan(riwayat)
            const nilaiTerakhir = riwayat[0] ? Number(riwayat[0].score) || 0 : null
            const nilaiTerbaik = riwayat.length ? Math.max(...riwayat.map((a) => Number(a.score) || 0)) : null
            const siap = daftarSoal.length > 0
            return (
              <article key={sub.id} className="card-surface bs-subtopic-card animate-in" style={{ padding: 20, borderTop: `6px solid ${sub.accent}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start', marginBottom: 12 }}>
                  <div style={{ width: 52, height: 52, borderRadius: 16, background: sub.soft, color: sub.deep, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `2px solid ${sub.border}`, flexShrink: 0 }}>
                    <Icon size={26} />
                  </div>
                  <span style={{ padding: '6px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: status.bg, color: status.color, border: `2px solid ${status.border}`, whiteSpace: 'nowrap' }}>
                    {status.label}
                  </span>
                </div>

                <p style={{ margin: '0 0 4px 0', fontSize: 12, fontWeight: 800, color: '#8A6A3E', letterSpacing: '.04em', textTransform: 'uppercase' }}>
                  Subtopik {idx + 1}
                </p>
                <h3 style={{ margin: '0 0 6px 0', fontSize: 19, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', lineHeight: 1.3 }}>
                  {sub.label}
                </h3>
                <p style={{ margin: '0 0 14px 0', color: '#7A5A30', fontSize: 14, lineHeight: 1.7 }}>
                  {sub.description}
                </p>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                  <span style={{ padding: '5px 10px', borderRadius: 10, background: '#FFFBF0', border: '2px solid #F0E2CD', fontSize: 13, fontWeight: 700, color: '#5B4326' }}>
                    {daftarSoal.length} / {BANK_TARGET_PER_SUBTOPIC} soal
                  </span>
                  {nilaiTerakhir !== null ? (
                    <span style={{ padding: '5px 10px', borderRadius: 10, background: sub.soft, border: `2px solid ${sub.border}`, fontSize: 13, fontWeight: 700, color: sub.deep }}>
                      Nilai terakhir: {nilaiTerakhir}
                    </span>
                  ) : (
                    <span style={{ padding: '5px 10px', borderRadius: 10, background: '#FFFBF0', border: '2px solid #F0E2CD', fontSize: 13, fontWeight: 700, color: '#8A6A3E' }}>
                      Belum ada nilai
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 13, color: '#7A5A30', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {nilaiTerbaik !== null ? (<><Award size={15} /> Terbaik: {nilaiTerbaik}</>) : (<><Sparkles size={15} /> Ayo mulai</>)}
                  </span>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ padding: '11px 18px', fontSize: 15, minHeight: 46, background: siap ? sub.accent : undefined, boxShadow: siap ? `0 5px 0 ${sub.deep}` : undefined }}
                    disabled={!siap}
                    onClick={() => mulaiLatihan(sub.label)}
                  >
                    <Play size={17} /> {riwayat.length ? 'Latihan Lagi' : 'Mulai Latihan'}
                  </button>
                </div>
                {!siap && (
                  <p style={{ margin: '10px 0 0 0', fontSize: 13, color: '#A6503C', fontWeight: 600 }}>
                    Soal untuk subtopik ini belum tersedia.
                  </p>
                )}
              </article>
            )
          })}
        </div>
      )}

      <section className="card-surface" style={{ padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: '0 0 4px 0', fontSize: 21, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', display: 'flex', alignItems: 'center', gap: 8 }}>
              <History size={20} /> Riwayat Latihan Terakhir
            </h3>
            <p style={{ margin: 0, color: '#7A5A30', fontSize: 14 }}>
              Setiap latihan yang selesai otomatis tersimpan di riwayat nilaimu.
            </p>
          </div>
          <button type="button" className="btn-secondary" style={{ padding: '9px 14px', fontSize: 13, minHeight: 42 }} onClick={() => { sound.click(); muatData() }}>
            <RefreshCw size={15} /> Muat ulang
          </button>
        </div>

        {historyWarning && (
          <p style={{ margin: '0 0 12px 0', padding: '10px 14px', borderRadius: 14, background: '#FFF3D6', border: '2px solid #F3D48E', color: '#7A5200', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={16} /> {historyWarning}
          </p>
        )}

        {history.length === 0 ? (
          <div style={{ padding: '18px 16px', borderRadius: 16, background: '#FFFBF0', border: '2px dashed #E4D5C0', color: '#7A5A30', textAlign: 'center' }}>
            Belum ada riwayat latihan. Pilih subtopik di atas untuk mulai mengerjakan.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {history.slice(0, 6).map((item) => {
              const nilai = Number(item.score) || 0
              const tuntas = nilai >= NILAI_TUNTAS_LATIHAN
              const benar = item.details?.correctCount
              const total = item.details?.total
              return (
                <div key={item.id} className="bs-history-row">
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontWeight: 700, color: '#4A2C00', fontSize: 15 }}>
                      {item.details?.subtopic || 'Latihan Bank Soal'}
                    </p>
                    <p style={{ margin: '2px 0 0 0', fontSize: 13, color: '#7A5A30' }}>
                      {formatTanggal(item.completed_at)}
                      {benar != null && total != null ? ` - ${benar} dari ${total} soal benar` : ''}
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                    <span style={{ padding: '5px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: tuntas ? '#E2F8EC' : '#FFF3D6', color: tuntas ? '#257A52' : '#946200', border: `2px solid ${tuntas ? '#B8E8CC' : '#F3D48E'}` }}>
                      {tuntas ? 'Tuntas' : 'Latihan lagi'}
                    </span>
                    <span style={{ minWidth: 54, textAlign: 'center', fontFamily: 'Fredoka, sans-serif', fontWeight: 700, fontSize: 20, color: tuntas ? '#257A52' : '#946200' }}>
                      {nilai}
                    </span>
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
