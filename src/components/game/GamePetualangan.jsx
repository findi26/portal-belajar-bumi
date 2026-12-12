import { useEffect, useMemo, useRef, useState } from 'react'
import { ExternalLink, RefreshCw, Gamepad2 } from 'lucide-react'
import { supabase as defaultSupabase } from '../../lib/supabaseClient'
import { useAuth } from '../../context/AuthContext'
import { sound } from '../../lib/sound'

/**
 * GamePetualangan (wrapper engine asli)
 * - Memuat engine game asli dari /public/game/index.html (repo petualangan-bumi).
 * - Meneruskan nama siswa dan userId ke game.
 * - Menerima event skor dari game (postMessage) lalu menyimpan ke Supabase.
 * - Tetap menerima props: userId, supabaseClient.
 */
export default function GamePetualangan({ userId, supabaseClient }) {
  const supabase = supabaseClient || defaultSupabase
  const { profile } = useAuth()
  const iframeRef = useRef(null)
  const savedIdsRef = useRef(new Set())
  const [saveMsg, setSaveMsg] = useState('')
  const [lastScore, setLastScore] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [quizQuestions, setQuizQuestions] = useState([])

  useEffect(() => {
    sound.pauseMusic('game')
    return () => sound.resumeMusic('game')
  }, [])

  useEffect(() => {
    let cancelled = false
    const loadQuiz = async () => {
      const { data, error } = await supabase
        .from('questions')
        .select('id, question_text, options, correct_answer, explanation')
        .eq('category', 'game_kuis')
        .order('created_at', { ascending: true })
      if (cancelled || error || !data) return
      const letters = ['A', 'B', 'C', 'D']
      const normalized = data.map((row) => {
        const opts = letters
          .filter((k) => row.options?.[k])
          .map((k) => ({ t: row.options[k] }))
        return {
          q: row.question_text,
          opts,
          a: Math.max(0, letters.indexOf(String(row.correct_answer || 'A').toUpperCase())),
          explanation: row.explanation || '',
        }
      }).filter((q) => q.q && q.opts.length >= 2)
      setQuizQuestions(normalized)
    }
    loadQuiz()
    return () => { cancelled = true }
  }, [supabase])

  const kirimSoal = () => {
    const win = iframeRef.current?.contentWindow
    if (!win || quizQuestions.length === 0) return
    win.postMessage({ type: 'PORTAL_QUIZ_QUESTIONS', questions: quizQuestions }, window.location.origin)
  }

  useEffect(() => {
    kirimSoal()
  }, [quizQuestions, reloadKey])

  const gameUrl = useMemo(() => {
    const params = new URLSearchParams()
    if (profile?.full_name) params.set('name', profile.full_name)
    if (userId) params.set('userId', userId)
    const qs = params.toString()
    return `${import.meta.env.BASE_URL}game/index.html${qs ? `?${qs}` : ''}`
  }, [profile?.full_name, userId, reloadKey])

  useEffect(() => {
    const handleMessage = async (event) => {
      const data = event.data
      if (!data || data.type !== 'PETUALANGAN_BUMI_SCORE') return
      if (event.origin !== window.location.origin) return
      const payload = data.payload || {}

      // Hindari simpan ganda
      const uniqueId = payload.id || `${payload.waktu || ''}-${payload.aktivitas || ''}-${payload.skor || ''}`
      if (savedIdsRef.current.has(uniqueId)) return
      savedIdsRef.current.add(uniqueId)

      const rawSkor = Number(payload.skor ?? payload.score ?? 0)
      const bintang = Number(payload.bintang)
      let normalizedScore = 0
      if (Number.isFinite(bintang) && bintang >= 0) {
        // Game memberi 1-3 bintang; ubah ke skala 0-100.
        normalizedScore = Math.round((Math.min(3, bintang) / 3) * 100)
      } else if (Number.isFinite(rawSkor)) {
        normalizedScore = Math.round(rawSkor > 100 ? rawSkor / 3 : rawSkor)
      }
      normalizedScore = Math.max(0, Math.min(100, normalizedScore))
      const maxScore = 100

      setLastScore(normalizedScore)
      setSaveMsg('Menyimpan skor ke dashboard...')
      if (normalizedScore >= 70) sound.win()
      else sound.success()

      if (!userId) {
        setSaveMsg('Skor diterima dari game, tetapi sesi pengguna tidak ditemukan sehingga belum tersimpan.')
        return
      }

      const { error } = await supabase.from('student_scores').insert({
        student_id: userId,
        activity_type: 'game_petualangan',
        score: normalizedScore,
        max_score: maxScore,
        details: {
          source: 'petualangan-bumi-engine',
          game_payload: payload,
        },
        completed_at: new Date().toISOString(),
      })

      if (error) {
        console.error('Gagal menyimpan skor game:', error.message)
        setSaveMsg('Skor diterima dari game, tetapi gagal disimpan ke Supabase.')
        // izinkan coba simpan lagi jika event sama datang ulang
        savedIdsRef.current.delete(uniqueId)
      } else {
        setSaveMsg('Skor game berhasil disimpan ke dashboard.')
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [supabase, userId])

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="card-surface" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div>
            <p className="label-pill" style={{ marginBottom: 8, fontSize: 12 }}>
              <Gamepad2 size={14} /> Game terintegrasi
            </p>
            <h2 style={{ margin: 0, fontSize: 28, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Game Petualangan Bumi</h2>
            <p style={{ margin: '6px 0 0 0', color: '#7A5A30', lineHeight: 1.8 }}>
              Mainkan game petualangan dari modul asli. Skor akan dikirim ke dashboard saat aktivitas selesai.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn-secondary" onClick={() => { sound.back(); setReloadKey((k) => k + 1) }} style={{ padding: '10px 14px' }}>
              <RefreshCw size={16} /> Muat ulang game
            </button>
            <a className="btn-primary" href={gameUrl} target="_blank" rel="noreferrer" style={{ padding: '12px 16px', fontSize: 15 }}>
              <ExternalLink size={16} /> Buka tab baru
            </a>
          </div>
        </div>

        <div style={{ marginTop: 14, padding: 14, borderRadius: 16, background: '#FFF8ED', border: '2px solid #F0E2CD', color: '#7A5A30', fontSize: 14 }}>
          <strong style={{ color: '#4A2C00' }}>Status skor:</strong>{' '}
          {saveMsg || 'Belum ada skor yang diterima dari game.'}
          {lastScore !== null ? ` (Skor terakhir: ${lastScore})` : ''}
        </div>
      </div>

      <div className="card-surface" style={{ padding: 10, overflow: 'hidden' }}>
        <iframe
          ref={iframeRef}
          key={reloadKey}
          src={gameUrl}
          onLoad={kirimSoal}
          title="Game Petualangan Bawah Tanah Bumi"
          style={{ width: '100%', minHeight: '78vh', border: 0, borderRadius: 18, background: '#87CEEB' }}
          allow="autoplay; fullscreen"
        />
      </div>
    </div>
  )
}
