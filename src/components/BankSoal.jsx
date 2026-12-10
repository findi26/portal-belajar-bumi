import { useEffect, useState } from 'react'
import { CheckCircle2, RefreshCw, FileQuestion } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { sound } from '../lib/sound'

export default function BankSoal({ studentId }) {
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [score, setScore] = useState(0)
  const [saveMsg, setSaveMsg] = useState('')

  const loadQuestions = async () => {
    setLoading(true)
    setError('')
    setSubmitted(false)
    setAnswers({})
    setSaveMsg('')
    const { data, error: err } = await supabase
      .from('questions')
      .select('id, sub_topic, question_text, options, correct_answer, explanation')
      .eq('category', 'bank_soal')
      .order('created_at', { ascending: true })

    if (err) {
      setError('Gagal memuat soal. Silakan coba lagi.')
      setQuestions([])
    } else {
      setQuestions(data || [])
    }
    setLoading(false)
  }

  useEffect(() => { loadQuestions() }, [])

  const handleSelect = (qId, optionKey) => {
    if (submitted) return
    sound.click()
    setAnswers((prev) => ({ ...prev, [qId]: optionKey }))
  }

  const handleSubmit = async () => {
    if (questions.length === 0) return
    let correctCount = 0
    const details = questions.map((q) => {
      const chosen = answers[q.id] || null
      const isCorrect = chosen === q.correct_answer
      if (isCorrect) correctCount++
      return { question_id: q.id, chosen, correct: q.correct_answer, isCorrect }
    })
    const finalScore = Math.round((correctCount / questions.length) * 100)
    setScore(finalScore)
    setSubmitted(true)
    if (finalScore >= 70) sound.win()
    else sound.success()

    if (!studentId) {
      setSaveMsg('Nilai dihitung, tetapi sesi pengguna tidak ditemukan sehingga belum tersimpan.')
      return
    }

    const { error: saveError } = await supabase.from('student_scores').insert({
      student_id: studentId,
      activity_type: 'bank_soal',
      score: finalScore,
      max_score: 100,
      details: { answers: details, correctCount, total: questions.length },
      completed_at: new Date().toISOString(),
    })

    if (saveError) {
      setSaveMsg('Nilai sudah dihitung, tetapi gagal disimpan. Coba lagi nanti.')
      console.error(saveError.message)
    } else {
      setSaveMsg('Nilai berhasil disimpan.')
    }
  }

  if (loading) return <div className="card-surface" style={{ padding: 24, color: '#7A5A30', fontWeight: 600 }}>Memuat soal...</div>
  if (error) return (
    <div className="card-surface" style={{ padding: 24 }}>
      <p className="notice-error" style={{ marginBottom: 12 }}>{error}</p>
      <button className="btn-secondary" onClick={() => { sound.back(); loadQuestions() }}><RefreshCw size={16} /> Coba lagi</button>
    </div>
  )
  if (questions.length === 0) return (
    <div className="card-surface" style={{ padding: 24 }}>
      <h2 style={{ margin: '0 0 8px 0', fontSize: 24, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Bank Soal</h2>
      <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.8 }}>Belum ada soal yang tersedia. Guru dapat menambahkan soal dari Dashboard Guru.</p>
    </div>
  )

  const allAnswered = questions.every((q) => answers[q.id])

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="card-surface" style={{ padding: 24 }}>
        <p className="label-pill" style={{ marginBottom: 8, fontSize: 12 }}>
          <FileQuestion size={14} /> Evaluasi
        </p>
        <h2 style={{ margin: 0, fontSize: 28, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Bank Soal</h2>
        <p style={{ margin: '6px 0 0 0', color: '#7A5A30', lineHeight: 1.8 }}>
          Jawab semua pertanyaan, lalu kirim untuk melihat nilai dan pembahasan.
        </p>
      </div>

      {questions.map((q, idx) => (
        <div key={q.id} className="card-surface" style={{ padding: 20 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
            <span style={{ minWidth: 34, height: 34, borderRadius: 12, background: 'linear-gradient(180deg, #B07EF0 0%, #9B5DE5 100%)', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, boxShadow: '0 3px 0 #7A3FC4', fontFamily: 'Fredoka, sans-serif' }}>{idx + 1}</span>
            <div style={{ flex: 1 }}>
              {q.sub_topic && <p style={{ margin: '0 0 6px 0', fontSize: 12, color: '#8A6A3E', fontWeight: 700 }}>{q.sub_topic}</p>}
              <p style={{ margin: 0, color: '#4A2C00', lineHeight: 1.8, fontSize: 16, fontWeight: 600 }}>{q.question_text}</p>
            </div>
          </div>

          <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
            {['A', 'B', 'C', 'D'].map((key) => {
              const label = q.options?.[key]
              if (!label) return null
              const selected = answers[q.id] === key
              const isCorrect = q.correct_answer === key
              let bg = '#FFFFFF'
              let border = '2px solid #E4D5C0'
              let shadow = '0 4px 0 #E9DCC9'
              if (submitted) {
                if (isCorrect) { border = '2px solid #4CC38A'; bg = '#E9F9F0'; shadow = '0 4px 0 #B8E8CC' }
                else if (selected && !isCorrect) { border = '2px solid #FF6B5E'; bg = '#FFECEA'; shadow = '0 4px 0 #F5C4BE' }
              } else if (selected) {
                border = '2px solid #9B5DE5'; bg = '#F6EFFF'; shadow = '0 4px 0 #C9B4E8'
              }
              return (
                <button
                  key={key}
                  onClick={() => handleSelect(q.id, key)}
                  disabled={submitted}
                  style={{
                    textAlign: 'left', padding: '12px 14px', borderRadius: 16, border, background: bg,
                    cursor: submitted ? 'default' : 'pointer', display: 'flex', gap: 10, alignItems: 'flex-start',
                    minHeight: 48, boxShadow: shadow,
                    transition: 'transform .12s ease, box-shadow .12s ease',
                  }}
                >
                  <span style={{ fontWeight: 700, color: selected ? '#7A3FC4' : '#7A5A30', minWidth: 18, fontFamily: 'Fredoka, sans-serif' }}>{key}.</span>
                  <span style={{ color: '#4A2C00', lineHeight: 1.7, fontWeight: 500 }}>{label}</span>
                </button>
              )
            })}
          </div>

          {submitted && (
            <div style={{ marginTop: 14, padding: 14, borderRadius: 16, background: '#FFF8ED', border: '2px solid #F0E2CD' }}>
              <p style={{ margin: 0, fontSize: 14, color: '#4A2C00', lineHeight: 1.8 }}>
                <strong>Jawaban benar:</strong> {q.correct_answer}
              </p>
              {q.explanation && (
                <p style={{ margin: '6px 0 0 0', fontSize: 14, color: '#7A5A30', lineHeight: 1.8 }}>
                  <strong>Pembahasan:</strong> {q.explanation}
                </p>
              )}
            </div>
          )}
        </div>
      ))}

      <div className="card-cream" style={{ padding: 20, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <div>
          {submitted ? (
            <>
              <p style={{ margin: 0, fontWeight: 700, color: '#4A2C00', fontSize: 22, fontFamily: 'Fredoka, sans-serif' }}>Nilai kamu: {score}</p>
              <p style={{ margin: '4px 0 0 0', color: '#7A5A30' }}>{saveMsg}</p>
            </>
          ) : (
            <p style={{ margin: 0, color: '#7A5A30', fontWeight: 600 }}>{allAnswered ? 'Semua soal sudah dijawab. Kamu bisa mengirim jawaban sekarang.' : 'Jawab semua soal terlebih dahulu sebelum mengirim.'}</p>
          )}
        </div>
        {!submitted ? (
          <button className="btn-primary" onClick={handleSubmit} disabled={!allAnswered}>
            <CheckCircle2 size={18} /> Kirim Jawaban
          </button>
        ) : (
          <button className="btn-secondary" onClick={() => { sound.back(); loadQuestions() }}>
            <RefreshCw size={16} /> Kerjakan Lagi
          </button>
        )}
      </div>
    </div>
  )
}
