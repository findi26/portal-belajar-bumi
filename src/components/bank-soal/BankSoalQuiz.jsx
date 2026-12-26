import { useMemo, useState } from 'react'
import {
  ArrowLeft, CheckCircle2, XCircle, ChevronLeft, ChevronRight, Send,
  Lightbulb, RefreshCw, Trophy, Save, ListChecks, AlertTriangle,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { sound } from '../../lib/sound'
import { getSubtopic } from '../../lib/curriculum'
import Modal from '../Modal'

const HURUF = ['A', 'B', 'C', 'D']
const NILAI_TUNTAS_LATIHAN = 70

export default function BankSoalQuiz({ studentId, subtopic, questions, onExit }) {
  const meta = getSubtopic(subtopic)
  const total = questions.length

  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState({})
  const [phase, setPhase] = useState('quiz')
  const [result, setResult] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)

  const terjawab = useMemo(() => questions.filter((q) => answers[q.id]).length, [questions, answers])
  const belumDijawab = total - terjawab

  if (!total) {
    return (
      <div className="card-surface" style={{ padding: 24 }}>
        <h2 style={{ margin: '0 0 8px 0', fontSize: 24, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Soal belum tersedia</h2>
        <p style={{ margin: '0 0 14px 0', color: '#7A5A30' }}>Subtopik {subtopic} belum memiliki soal. Silakan kembali dan pilih subtopik lain.</p>
        <button type="button" className="btn-secondary" onClick={onExit}><ArrowLeft size={17} /> Kembali</button>
      </div>
    )
  }

  const soal = questions[Math.min(current, total - 1)]
  const pilihanTerpilih = answers[soal.id] || null

  const pilihJawaban = (qid, key) => {
    if (phase !== 'quiz') return
    sound.click()
    setAnswers((prev) => ({ ...prev, [qid]: key }))
  }

  const pindah = (next) => {
    if (next < 0 || next >= total) return
    sound.back()
    setCurrent(next)
  }

  const bukaKonfirmasi = () => {
    if (phase !== 'quiz') return
    if (belumDijawab > 0) {
      sound.click()
      setConfirmOpen(true)
    } else {
      kumpulkan()
    }
  }

  const simpanKeDatabase = async (hasil) => {
    if (!studentId) {
      setSaveMsg('Sesi siswa tidak ditemukan. Nilai dihitung, tetapi belum tersimpan.')
      return
    }
    setSaving(true)
    setSaveMsg('Menyimpan nilai ke riwayat...')
    const { error } = await supabase.from('student_scores').insert({
      student_id: studentId,
      activity_type: 'bank_soal',
      score: hasil.score,
      max_score: 100,
      details: {
        subtopic,
        answers: hasil.details,
        correctCount: hasil.correctCount,
        total: hasil.total,
      },
      completed_at: new Date().toISOString(),
    })
    setSaving(false)
    if (error) {
      setSaveMsg('Nilai sudah dihitung, tetapi gagal disimpan. Tekan "Simpan Ulang" untuk mencoba lagi.')
      console.error('Gagal menyimpan nilai bank soal:', error.message)
      sound.error()
      return
    }
    setSaved(true)
    setSaveMsg('Nilai berhasil disimpan ke riwayat.')
  }

  const kumpulkan = async () => {
    setConfirmOpen(false)
    if (phase !== 'quiz') return
    let correctCount = 0
    const details = questions.map((q) => {
      const chosen = answers[q.id] || null
      const isCorrect = chosen === q.correct_answer
      if (isCorrect) correctCount += 1
      return { question_id: q.id, chosen, correct: q.correct_answer, isCorrect }
    })
    const score = Math.round((correctCount / total) * 100)
    const hasil = { score, correctCount, total, details }
    setResult(hasil)
    setPhase('result')
    setCurrent(0)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    if (score >= NILAI_TUNTAS_LATIHAN) sound.win()
    else sound.success()
    await simpanKeDatabase(hasil)
  }

  const ulangi = () => {
    sound.back()
    setAnswers({})
    setCurrent(0)
    setResult(null)
    setSaved(false)
    setSaveMsg('')
    setPhase('quiz')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (phase === 'result' && result) {
    const tuntas = result.score >= NILAI_TUNTAS_LATIHAN
    return (
      <div style={{ display: 'grid', gap: 18 }}>
        <div className="card-surface" style={{ padding: 24 }}>
          <button type="button" className="btn-ghost" style={{ paddingLeft: 0, marginBottom: 12, color: '#7A5A30' }} onClick={onExit}>
            <ArrowLeft size={18} /> Kembali ke Daftar Subtopik
          </button>
          <div className="bs-result-head">
            <div className="bs-score-circle pop-in" style={{ background: tuntas ? '#E2F8EC' : '#FFF3D6', borderColor: tuntas ? '#8ED9B0' : '#F0CB72', color: tuntas ? '#257A52' : '#946200' }}>
              <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase' }}>Nilai</span>
              <span style={{ fontSize: 54, fontFamily: 'Fredoka, sans-serif', lineHeight: 1 }}>{result.score}</span>
              <span style={{ fontSize: 13, fontWeight: 700 }}>dari 100</span>
            </div>
            <div style={{ minWidth: 0 }}>
              <p style={{ margin: '0 0 6px 0', fontSize: 12, fontWeight: 800, color: meta.deep, letterSpacing: '.04em', textTransform: 'uppercase' }}>{subtopic}</p>
              <h2 style={{ margin: '0 0 8px 0', fontSize: 28, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                {tuntas ? <Trophy size={28} color="#257A52" /> : <Lightbulb size={28} color="#946200" />}
                {tuntas ? 'Hebat, kamu tuntas!' : 'Semangat, ayo coba lagi!'}
              </h2>
              <p style={{ margin: '0 0 10px 0', color: '#7A5A30', lineHeight: 1.8 }}>
                Kamu menjawab benar <strong>{result.correctCount}</strong> dari <strong>{result.total}</strong> soal. Baca pembahasan di bawah untuk memperdalam pemahamanmu, lalu kamu boleh mengulang latihan.
              </p>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: saved ? '#257A52' : (saveMsg.includes('gagal') ? '#A6503C' : '#7A5A30'), display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {saved ? <CheckCircle2 size={17} /> : <Save size={17} />}
                {saveMsg || 'Menyimpan nilai...'}
                {!saved && !saving && saveMsg.includes('gagal') && (
                  <button type="button" className="btn-secondary" style={{ padding: '7px 12px', fontSize: 13, minHeight: 36 }} onClick={() => simpanKeDatabase(result)}>
                    <RefreshCw size={14} /> Simpan Ulang
                  </button>
                )}
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
                <button type="button" className="btn-primary" onClick={ulangi}><RefreshCw size={17} /> Kerjakan Lagi</button>
                <button type="button" className="btn-secondary" onClick={onExit}><ListChecks size={17} /> Pilih Subtopik Lain</button>
              </div>
            </div>
          </div>
        </div>

        <div className="card-surface" style={{ padding: 22 }}>
          <h3 style={{ margin: '0 0 4px 0', fontSize: 22, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Lightbulb size={21} /> Pembahasan Jawaban
          </h3>
          <p style={{ margin: '0 0 16px 0', color: '#7A5A30', fontSize: 14 }}>
            Periksa jawabanmu dan baca pembahasan setiap soal berikut.
          </p>
          <div style={{ display: 'grid', gap: 16 }}>
            {questions.map((q, idx) => {
              const chosen = answers[q.id] || null
              const benar = chosen === q.correct_answer
              return (
                <div key={q.id} style={{ border: `2px solid ${benar ? '#B8E8CC' : '#FFC9C3'}`, borderRadius: 18, padding: 18, background: benar ? '#F6FDF9' : '#FFF8F7' }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
                    <span style={{ minWidth: 34, height: 34, borderRadius: 12, background: benar ? '#4CC38A' : '#FF6B5E', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, flexShrink: 0 }}>{idx + 1}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: '0 0 4px 0', fontSize: 12, fontWeight: 800, color: '#8A6A3E' }}>{q.sub_topic}</p>
                      <p style={{ margin: 0, color: '#4A2C00', lineHeight: 1.75, fontWeight: 600 }}>{q.question_text}</p>
                    </div>
                    <span style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13, fontWeight: 700, color: benar ? '#257A52' : '#A63A3A' }}>
                      {benar ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
                      {benar ? 'Benar' : 'Belum tepat'}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
                    {HURUF.map((key) => {
                      const teks = q.options?.[key]
                      if (!teks) return null
                      const kunciBenar = q.correct_answer === key
                      const dipilih = chosen === key
                      let cls = 'bs-review-option'
                      if (kunciBenar) cls += ' correct'
                      else if (dipilih) cls += ' wrong'
                      return (
                        <div key={key} className={cls}>
                          <strong style={{ minWidth: 20 }}>{key}.</strong>
                          <span style={{ flex: 1 }}>{teks}</span>
                          {kunciBenar && <span style={{ fontSize: 12, fontWeight: 800, color: '#257A52' }}>Kunci Jawaban</span>}
                          {dipilih && !kunciBenar && <span style={{ fontSize: 12, fontWeight: 800, color: '#A63A3A' }}>Jawabanmu</span>}
                          {dipilih && kunciBenar && <span style={{ fontSize: 12, fontWeight: 800, color: '#257A52' }}>Jawabanmu</span>}
                        </div>
                      )
                    })}
                  </div>

                  <div style={{ marginTop: 12, padding: '12px 14px', borderRadius: 14, background: '#FFF8ED', border: '2px solid #F0E2CD' }}>
                    <p style={{ margin: 0, fontSize: 13, color: '#7A5A30', fontWeight: 700 }}>
                      {chosen ? `Jawabanmu: ${chosen}. ${q.options?.[chosen] || ''}` : 'Kamu tidak memilih jawaban pada soal ini.'}
                    </p>
                    <p style={{ margin: '6px 0 0 0', fontSize: 14, color: '#4A2C00', lineHeight: 1.75 }}>
                      <strong>Pembahasan:</strong> {q.explanation || 'Belum ada pembahasan untuk soal ini.'}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="card-surface" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
          <button type="button" className="btn-ghost" style={{ paddingLeft: 0, color: '#7A5A30' }} onClick={() => { sound.back(); onExit() }}>
            <ArrowLeft size={18} /> Kembali ke Daftar Subtopik
          </button>
          <span style={{ padding: '6px 12px', borderRadius: 999, background: meta.soft, color: meta.deep, border: `2px solid ${meta.border}`, fontSize: 13, fontWeight: 700 }}>
            {subtopic}
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
          <strong style={{ color: '#4A2C00', fontSize: 15 }}>Soal {current + 1} dari {total}</strong>
          <span style={{ color: '#7A5A30', fontSize: 14, fontWeight: 600 }}>Terjawab {terjawab} / {total}</span>
        </div>
        <div className="bs-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={terjawab} aria-label="Kemajuan menjawab soal">
          <div className="bs-progress-fill" style={{ width: `${Math.round((terjawab / total) * 100)}%`, background: meta.accent }} />
        </div>
      </div>

      <div className="bs-quiz-layout">
        <div style={{ display: 'grid', gap: 16, minWidth: 0 }}>
          <article className="card-surface animate-in" key={soal.id} style={{ padding: 22, borderTop: `6px solid ${meta.accent}` }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 14 }}>
              <span style={{ minWidth: 44, height: 44, borderRadius: 14, background: meta.accent, color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 18, fontFamily: 'Fredoka, sans-serif', boxShadow: `0 4px 0 ${meta.deep}`, flexShrink: 0 }}>
                {current + 1}
              </span>
              <div style={{ minWidth: 0 }}>
                <p style={{ margin: '0 0 4px 0', fontSize: 12, color: '#8A6A3E', fontWeight: 800 }}>{soal.sub_topic || subtopic}</p>
                <p style={{ margin: 0, color: '#4A2C00', lineHeight: 1.8, fontSize: 18, fontWeight: 600 }}>{soal.question_text}</p>
              </div>
            </div>

            <div role="radiogroup" aria-label={`Pilihan jawaban soal ${current + 1}`} style={{ display: 'grid', gap: 10, marginTop: 16 }}>
              {HURUF.map((key) => {
                const teks = soal.options?.[key]
                if (!teks) return null
                const dipilih = pilihanTerpilih === key
                return (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={dipilih}
                    className={`bs-option${dipilih ? ' selected' : ''}`}
                    style={dipilih ? { borderColor: meta.accent, background: meta.soft, boxShadow: `0 4px 0 ${meta.border}` } : undefined}
                    onClick={() => pilihJawaban(soal.id, key)}
                  >
                    <span className="bs-option-letter" style={dipilih ? { background: meta.accent, color: '#fff', borderColor: meta.accent } : undefined}>{key}</span>
                    <span style={{ color: '#4A2C00', lineHeight: 1.7, fontWeight: 500, flex: 1 }}>{teks}</span>
                    {dipilih && <CheckCircle2 size={20} style={{ color: meta.deep, flexShrink: 0 }} />}
                  </button>
                )
              })}
            </div>
          </article>

          <div className="card-cream" style={{ padding: 18, display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn-secondary" style={{ minHeight: 46, padding: '10px 18px', fontSize: 15 }} onClick={() => pindah(current - 1)} disabled={current === 0}>
              <ChevronLeft size={18} /> Sebelumnya
            </button>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: 1, justifyContent: 'flex-end' }}>
              <button type="button" className="btn-secondary" style={{ minHeight: 46, padding: '10px 18px', fontSize: 15 }} onClick={bukaKonfirmasi}>
                <Send size={17} /> Kumpulkan Jawaban
              </button>
              {current < total - 1 ? (
                <button type="button" className="btn-primary" style={{ minHeight: 46, padding: '10px 20px', fontSize: 15, background: meta.accent, boxShadow: `0 5px 0 ${meta.deep}` }} onClick={() => pindah(current + 1)}>
                  Selanjutnya <ChevronRight size={18} />
                </button>
              ) : (
                <button type="button" className="btn-primary" style={{ minHeight: 46, padding: '10px 20px', fontSize: 15 }} onClick={bukaKonfirmasi}>
                  <Send size={17} /> Selesai & Lihat Nilai
                </button>
              )}
            </div>
          </div>
        </div>

        <aside className="card-surface bs-quiz-side" style={{ padding: 18, alignSelf: 'start' }}>
          <h3 style={{ margin: '0 0 4px 0', fontSize: 18, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ListChecks size={18} /> Navigasi Soal
          </h3>
          <p style={{ margin: '0 0 12px 0', fontSize: 13, color: '#7A5A30' }}>Klik nomor untuk berpindah soal.</p>
          <div className="bs-nav-grid">
            {questions.map((q, idx) => {
              const dijawab = Boolean(answers[q.id])
              const aktif = idx === current
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`bs-nav-btn${dijawab ? ' answered' : ''}${aktif ? ' active' : ''}`}
                  aria-label={`Soal nomor ${idx + 1}${dijawab ? ', sudah dijawab' : ', belum dijawab'}`}
                  aria-current={aktif ? 'true' : undefined}
                  onClick={() => pindah(idx)}
                >
                  {idx + 1}
                </button>
              )
            })}
          </div>
          <div style={{ marginTop: 14, display: 'grid', gap: 6, fontSize: 13, color: '#7A5A30' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className="bs-legend" style={{ background: meta.accent }} /> Soal yang sedang dikerjakan</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className="bs-legend" style={{ background: meta.soft, border: `2px solid ${meta.accent}` }} /> Sudah dijawab</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className="bs-legend" style={{ background: '#fff', border: '2px solid #E4D5C0' }} /> Belum dijawab</span>
          </div>
          <div style={{ marginTop: 14, padding: '10px 12px', borderRadius: 14, background: '#FFF8ED', border: '2px solid #F0E2CD', fontSize: 13, color: '#7A5A30', lineHeight: 1.7 }}>
            <strong style={{ color: '#4A2C00' }}>Petunjuk:</strong> tidak ada batas waktu. Kamu bebas mengubah jawaban sebelum menekan tombol kumpulkan.
          </div>
        </aside>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Masih ada soal yang kosong"
        subtitle="Konfirmasi"
        maxWidth={460}
        footer={(
          <>
            <button type="button" className="btn-secondary" onClick={() => { setConfirmOpen(false); sound.back() }}>Periksa Lagi</button>
            <button type="button" className="btn-primary" onClick={kumpulkan}><Send size={17} /> Tetap Kumpulkan</button>
          </>
        )}
      >
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: 14, borderRadius: 16, background: '#FFF3D6', border: '2px solid #F3D48E', color: '#7A5200' }}>
          <AlertTriangle size={22} style={{ flexShrink: 0, marginTop: 2 }} />
          <p style={{ margin: 0, lineHeight: 1.75, fontWeight: 600 }}>
            Kamu belum menjawab <strong>{belumDijawab}</strong> dari {total} soal. Soal yang kosong akan dihitung salah. Yakin ingin mengumpulkan sekarang?
          </p>
        </div>
      </Modal>
    </div>
  )
}
