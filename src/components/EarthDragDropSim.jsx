import { useEffect, useRef, useState } from 'react'
import { RotateCcw, CheckCircle2, Presentation, Volume2, VolumeX, GripVertical } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { sound } from '../lib/sound'

const LAYERS = [
  { id: 'kerak', name: 'Kerak Bumi', color: '#C68642', emoji: '🪨' },
  { id: 'mantel', name: 'Mantel Bumi', color: '#FF8C42', emoji: '🔥' },
  { id: 'inti-luar', name: 'Inti Luar', color: '#FF4E3A', emoji: '🌋' },
  { id: 'inti-dalam', name: 'Inti Dalam', color: '#FFD93D', emoji: '⭐' },
]

const CORRECT_ORDER = ['kerak', 'mantel', 'inti-luar', 'inti-dalam']

const SLOT_LABELS = [
  'Posisi 1 (Paling luar)',
  'Posisi 2',
  'Posisi 3',
  'Posisi 4 (Paling dalam)',
]

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function EarthDragDropSim({ studentId }) {
  const [bank, setBank] = useState(() => shuffle(LAYERS))
  const [slots, setSlots] = useState([null, null, null, null])
  const [selectedId, setSelectedId] = useState(null)
  const [draggingId, setDraggingId] = useState(null)
  const [ghost, setGhost] = useState(null)
  const [hoverSlot, setHoverSlot] = useState(null)
  const [result, setResult] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [showPresent, setShowPresent] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const dragState = useRef(null)
  const ignoreClick = useRef(false)

  useEffect(() => { sound.setEnabled(soundOn) }, [soundOn])

  useEffect(() => () => {
    document.body.style.userSelect = ''
    document.body.style.cursor = ''
  }, [])

  const placeToSlot = (layerId, slotIndex) => {
    const replaced = slots[slotIndex]
    setSlots((prev) => {
      const next = [...prev]
      const existingIdx = next.findIndex((x) => x === layerId)
      if (existingIdx !== -1) next[existingIdx] = null
      next[slotIndex] = layerId
      return next
    })
    setBank((prev) => {
      let next = prev.filter((l) => l.id !== layerId)
      if (replaced && replaced !== layerId) {
        const replacedLayer = LAYERS.find((l) => l.id === replaced)
        if (replacedLayer && !next.find((l) => l.id === replaced)) next = [...next, replacedLayer]
      }
      return next
    })
    setSelectedId(null)
    setResult(null)
    setSaveMsg('')
    sound.drop()
  }

  const returnToBank = (slotIndex) => {
    const layerId = slots[slotIndex]
    if (!layerId) return
    const layer = LAYERS.find((l) => l.id === layerId)
    setSlots((prev) => {
      const next = [...prev]
      next[slotIndex] = null
      return next
    })
    setBank((prev) => (prev.find((l) => l.id === layerId) ? prev : [...prev, layer]))
    setResult(null)
    setSaveMsg('')
    sound.back()
  }

  // Drag dengan pointer events: berlaku untuk mouse, sentuh, dan pena.
  const mulaiDrag = (e, layerId) => {
    if (e.button !== undefined && e.button !== 0) return

    const el = e.currentTarget
    const layer = LAYERS.find((l) => l.id === layerId)
    dragState.current = {
      pointerId: e.pointerId,
      layerId,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    }

    const move = (ev) => {
      const st = dragState.current
      if (!st || ev.pointerId !== st.pointerId) return
      const dx = ev.clientX - st.startX
      const dy = ev.clientY - st.startY

      if (!st.moved && Math.hypot(dx, dy) > 6) {
        st.moved = true
        setDraggingId(layerId)
        setSelectedId(null)
        document.body.style.userSelect = 'none'
        document.body.style.cursor = 'grabbing'
        try { el.setPointerCapture(ev.pointerId) } catch { /* diabaikan */ }
        sound.pick()
      }

      if (!st.moved) return
      if (ev.cancelable) ev.preventDefault()

      setGhost({ x: ev.clientX, y: ev.clientY, label: layer?.name || '' })

      const under = document.elementFromPoint(ev.clientX, ev.clientY)
      const slotEl = under?.closest?.('[data-slot-index]')
      setHoverSlot(slotEl ? Number(slotEl.getAttribute('data-slot-index')) : null)
    }

    const selesai = (ev) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', selesai)
      window.removeEventListener('pointercancel', selesai)

      const st = dragState.current
      dragState.current = null
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
      setGhost(null)
      setDraggingId(null)
      setHoverSlot(null)
      try { el.releasePointerCapture(ev.pointerId) } catch { /* diabaikan */ }

      if (!st) return

      if (st.moved) {
        // Cegah klik yang terpicu setelah drag selesai.
        ignoreClick.current = true
        window.setTimeout(() => { ignoreClick.current = false }, 350)

        const under = document.elementFromPoint(ev.clientX, ev.clientY)
        const slotEl = under?.closest?.('[data-slot-index]')
        if (slotEl) {
          placeToSlot(st.layerId, Number(slotEl.getAttribute('data-slot-index')))
        }
      } else {
        // Ketukan singkat: pilih label untuk dipindahkan lewat klik.
        sound.click()
        setSelectedId((prev) => (prev === st.layerId ? null : st.layerId))
      }
    }

    window.addEventListener('pointermove', move, { passive: false })
    window.addEventListener('pointerup', selesai)
    window.addEventListener('pointercancel', selesai)
  }

  // Klik untuk aksesibilitas (keyboard dan pengguna yang memilih ketuk-ketuk).
  const handleBankClick = (layerId) => {
    if (ignoreClick.current) return
    sound.click()
    setSelectedId((prev) => (prev === layerId ? null : layerId))
  }

  const handleSlotClick = (slotIndex) => {
    if (ignoreClick.current) return
    if (selectedId) {
      placeToSlot(selectedId, slotIndex)
    } else if (slots[slotIndex]) {
      returnToBank(slotIndex)
    } else {
      sound.click()
    }
  }

  const reset = () => {
    sound.back()
    setBank(shuffle(LAYERS))
    setSlots([null, null, null, null])
    setSelectedId(null)
    setResult(null)
    setSaveMsg('')
    setShowPresent(false)
  }

  const checkAnswer = async () => {
    const details = slots.map((id, idx) => ({
      position: idx + 1,
      positionLabel: SLOT_LABELS[idx],
      answer: id,
      correct: CORRECT_ORDER[idx],
      isCorrect: id === CORRECT_ORDER[idx],
    }))
    const score = details.filter((d) => d.isCorrect).length * 25
    setResult({ score, max: 100, details })
    if (score === 100) sound.win()
    else sound.success()

    if (!studentId) {
      setSaveMsg('Skor dihitung, tetapi belum tersimpan karena sesi pengguna tidak ditemukan.')
      return
    }

    setSaving(true)
    setSaveMsg('')
    const { error } = await supabase.from('student_scores').insert({
      student_id: studentId,
      activity_type: 'simulasi_drag_drop',
      score,
      max_score: 100,
      details: { order: details },
      completed_at: new Date().toISOString(),
    })
    setSaving(false)
    if (error) {
      setSaveMsg('Skor sudah dihitung, tetapi gagal disimpan. Coba lagi.')
      console.error(error.message)
    } else {
      setSaveMsg('Skor berhasil disimpan.')
    }
  }

  const allFilled = slots.every(Boolean)

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {ghost && (
        <div className="drag-ghost" style={{ left: ghost.x, top: ghost.y }}>
          {ghost.label}
        </div>
      )}

      <div className="card-surface" style={{ padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: 16 }}>
          <div>
            <p className="label-pill" style={{ marginBottom: 8, fontSize: 12 }}>Simulasi Digital</p>
            <h2 style={{ margin: 0, fontSize: 30, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Susun Lapisan Bumi</h2>
            <p style={{ margin: '6px 0 0 0', color: '#7A5A30', lineHeight: 1.8, maxWidth: 720 }}>
              Seret label lapisan ke posisi yang tepat, dari paling luar ke paling dalam. Kamu juga bisa mengetuk label lalu mengetuk kotak tujuan.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn-secondary" onClick={reset} style={{ padding: '10px 14px' }}>
              <RotateCcw size={16} /> Ulangi
            </button>
            <button
              className="btn-secondary"
              onClick={() => setSoundOn((v) => !v)}
              style={{ padding: '10px 14px' }}
              aria-label={soundOn ? 'Matikan suara' : 'Nyalakan suara'}
            >
              {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
          </div>
        </div>

        <div className="sim-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 1.1fr)', gap: 24 }}>
          {/* Bank label */}
          <div>
            <p style={{ margin: '0 0 10px 0', fontWeight: 700, color: '#4A2C00' }}>Label lapisan</p>
            <div
              style={{ minHeight: 150, padding: 14, borderRadius: 20, background: '#FFF8ED', border: '2px dashed #D9C8B0', display: 'flex', flexWrap: 'wrap', gap: 10, alignContent: 'flex-start' }}
            >
              {bank.length === 0 && <p style={{ margin: 0, color: '#7A5A30', fontSize: 14 }}>Semua label sudah ditempatkan.</p>}
              {bank.map((layer) => {
                const isSelected = selectedId === layer.id
                const isDragged = draggingId === layer.id
                return (
                  <button
                    key={layer.id}
                    type="button"
                    draggable={false}
                    onDragStart={(e) => e.preventDefault()}
                    onPointerDown={(e) => mulaiDrag(e, layer.id)}
                    onClick={() => handleBankClick(layer.id)}
                    aria-pressed={isSelected}
                    className="drag-chip"
                    style={{
                      padding: '12px 16px', borderRadius: 16,
                      border: isSelected ? '3px solid #9B5DE5' : '2px solid #E4D5C0',
                      background: isSelected ? '#F6EFFF' : '#FFFFFF',
                      fontWeight: 700, color: '#4A2C00', fontSize: 16,
                      minHeight: 52,
                      boxShadow: isDragged ? '0 2px 0 #E9DCC9' : isSelected ? '0 4px 0 #C9B4E8' : '0 4px 0 #E9DCC9',
                      display: 'inline-flex', alignItems: 'center', gap: 8,
                      opacity: isDragged ? 0.45 : 1,
                      transform: isDragged ? 'scale(0.97)' : 'none',
                      transition: 'opacity .1s ease, transform .1s ease',
                    }}
                  >
                    <GripVertical size={16} style={{ color: '#B29A7A' }} />
                    <span style={{ width: 13, height: 13, borderRadius: '50%', background: layer.color, display: 'inline-block', border: '2px solid #fff', boxShadow: '0 0 0 1px rgba(0,0,0,.08)' }} />
                    {layer.name}
                  </button>
                )
              })}
            </div>
            <p style={{ margin: '10px 0 0 0', fontSize: 13, color: '#7A5A30' }}>
              Petunjuk: tahan lalu seret label ke kotak tujuan. Bisa juga ketuk label lalu ketuk kotak.
            </p>
          </div>

          {/* Slots */}
          <div>
            <p style={{ margin: '0 0 10px 0', fontWeight: 700, color: '#4A2C00' }}>Penampang bumi (dari luar ke dalam)</p>
            <div style={{ display: 'grid', gap: 10 }}>
              {SLOT_LABELS.map((label, idx) => {
                const layerId = slots[idx]
                const layer = LAYERS.find((l) => l.id === layerId)
                const isCorrect = result ? result.details[idx].isCorrect : null
                const isOver = hoverSlot === idx
                return (
                  <div
                    key={label}
                    data-slot-index={idx}
                    data-sound="custom"
                    onClick={() => handleSlotClick(idx)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleSlotClick(idx) }}
                    className={`drop-slot${isOver ? ' over' : ''}`}
                    style={{
                      minHeight: 72, padding: 12, borderRadius: 18,
                      border: isCorrect === true ? '3px solid #4CC38A'
                        : isCorrect === false ? '3px solid #FF6B5E'
                          : isOver ? '3px solid #9B5DE5'
                            : selectedId ? '3px dashed #B79BE8' : '2px solid #E4D5C0',
                      background: isCorrect === true ? '#E9F9F0' : isCorrect === false ? '#FFECEA' : isOver ? '#F6EFFF' : '#FFFFFF',
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                      cursor: 'pointer', transform: isOver ? 'scale(1.01)' : 'none',
                      transition: 'transform .12s ease, border-color .12s ease, background-color .12s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#7A5A30', minWidth: 140 }}>{label}</span>
                      {layer ? (
                        <span className="pop-in" style={{ padding: '8px 12px', borderRadius: 12, background: layer.color + '22', color: '#4A2C00', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ width: 10, height: 10, borderRadius: '50%', background: layer.color }} />
                          {layer.name}
                        </span>
                      ) : (
                        <span style={{ color: '#B29A7A', fontSize: 14 }}>Letakkan label di sini</span>
                      )}
                    </div>
                    {layer && <span style={{ fontSize: 12, color: '#7A5A30' }}>Ketuk untuk melepas</span>}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, marginTop: 20, flexWrap: 'wrap', alignItems: 'center' }}>
          <button className="btn-primary" onClick={checkAnswer} disabled={!allFilled || saving}>
            <CheckCircle2 size={18} /> {saving ? 'Menyimpan...' : 'Periksa Jawaban'}
          </button>
          <button className="btn-secondary" onClick={() => { sound.click(); setShowPresent(true) }} disabled={!result}>
            <Presentation size={18} /> Mode Presentasi Hasil Pengamatan
          </button>
        </div>

        {result && (
          <div style={{ marginTop: 18, padding: 18, borderRadius: 18, background: '#FFF8ED', border: '2px solid #F0E2CD' }}>
            <p style={{ margin: '0 0 6px 0', fontWeight: 700, color: '#4A2C00', fontSize: 20, fontFamily: 'Fredoka, sans-serif' }}>Skor kamu: {result.score} / {result.max}</p>
            <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.8 }}>
              {result.score === result.max
                ? 'Bagus sekali. Susunan lapisan bumi kamu sudah benar semua.'
                : 'Masih ada yang belum tepat. Coba periksa lagi urutannya dari luar ke dalam.'}
            </p>
            {saveMsg && <p style={{ margin: '8px 0 0 0', color: '#7A5A30', fontSize: 14 }}>{saveMsg}</p>}
          </div>
        )}
      </div>

      {showPresent && result && (
        <div className="card-surface" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <p className="label-pill" style={{ marginBottom: 6, fontSize: 12 }}>Mode Presentasi Hasil Pengamatan</p>
              <h3 style={{ margin: 0, fontSize: 26, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Hasil Susunan Lapisan Bumi</h3>
            </div>
            <span className="chip">Skor: {result.score}/{result.max}</span>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {result.details.map((d) => {
              const answerName = LAYERS.find((l) => l.id === d.answer)?.name || '-'
              const correctName = LAYERS.find((l) => l.id === d.correct)?.name || '-'
              return (
                <div key={d.position} style={{ padding: 14, borderRadius: 14, border: '2px solid #F0E2CD', background: d.isCorrect ? '#E9F9F0' : '#FFECEA' }}>
                  <p style={{ margin: 0, fontWeight: 700, color: '#4A2C00' }}>{d.position}. {d.positionLabel}</p>
                  <p style={{ margin: '4px 0 0 0', color: '#7A5A30' }}>Jawaban kamu: <strong style={{ color: '#4A2C00' }}>{answerName}</strong></p>
                  {!d.isCorrect && <p style={{ margin: '4px 0 0 0', color: '#7A5A30' }}>Susunan yang tepat: <strong style={{ color: '#4A2C00' }}>{correctName}</strong></p>}
                </div>
              )
            })}
          </div>
          <p style={{ margin: '16px 0 0 0', color: '#7A5A30', lineHeight: 1.8 }}>
            Catatan pengamatan: Bumi tersusun dari lapisan-lapisan dengan ciri yang berbeda. Urutan dari luar ke dalam adalah Kerak Bumi, Mantel Bumi, Inti Luar, dan Inti Dalam.
          </p>
        </div>
      )}

      <style>{`
        @media (max-width: 900px) {
          .sim-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  )
}
