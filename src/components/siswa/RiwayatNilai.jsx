import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  History, RefreshCw, Gamepad2, FileQuestion, Layers, ClipboardList,
  Trophy, Award, CheckCircle2, XCircle, CalendarDays, Info,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { sound } from '../../lib/sound'
import { formatTanggal } from '../../lib/cbt'
import { normalizeSubtopicLabel } from '../../lib/curriculum'

const JENIS = {
  game_petualangan: {
    label: 'Game Petualangan', short: 'Game', icon: Gamepad2,
    color: '#6B34B8', bg: '#F5EDFF', border: '#D9C2F7',
  },
  bank_soal: {
    label: 'Bank Soal', short: 'Bank Soal', icon: FileQuestion,
    color: '#1F6FA3', bg: '#E9F5FF', border: '#B9DFF7',
  },
  simulasi_drag_drop: {
    label: 'Misi Inti Bumi', short: 'Misi Inti', icon: Layers,
    color: '#B5541A', bg: '#FFF1E4', border: '#FFD3AE',
  },
  cbt: {
    label: 'Ujian CBT', short: 'CBT', icon: ClipboardList,
    color: '#257A52', bg: '#E8F8F0', border: '#B7E8CC',
  },
}

const URUTAN_JENIS = ['cbt', 'bank_soal', 'simulasi_drag_drop', 'game_petualangan']

function persenDari(item) {
  const nilai = Number(item.score) || 0
  const maks = Number(item.max_score) || 100
  if (maks <= 0) return 0
  return Math.max(0, Math.min(100, Math.round((nilai / maks) * 100)))
}

function rincianItem(item) {
  const d = item.details || {}
  if (item.activity_type === 'bank_soal') {
    const subtopik = d.subtopic ? normalizeSubtopicLabel(d.subtopic) : 'Latihan Bank Soal'
    const benar = d.correctCount ?? d.benar
    const total = d.total
    return {
      utama: subtopik,
      tambahan: benar != null && total != null ? `${benar} dari ${total} soal benar` : 'Latihan mandiri tanpa batas waktu',
      lulus: null,
    }
  }
  if (item.activity_type === 'cbt') {
    const kkm = Number(d.kkm) || 75
    const lulus = typeof d.passed === 'boolean' ? d.passed : (Number(item.score) || 0) >= kkm
    const benar = d.correct_count != null && d.total_questions != null
      ? `${d.correct_count} dari ${d.total_questions} soal benar`
      : null
    const bagian = [`Percobaan ke-${d.attempt_number || 1}`, kkm ? `KKM ${kkm}` : null, benar].filter(Boolean)
    return { utama: d.title || 'Ujian CBT', tambahan: bagian.join(' - '), lulus }
  }
  if (item.activity_type === 'simulasi_drag_drop') {
    return {
      utama: 'Misi Inti Bumi',
      tambahan: d.benar != null && d.total != null ? `${d.benar} dari ${d.total} soal benar` : 'Simulasi penampang bumi',
      lulus: null,
    }
  }
  return { utama: 'Game Petualangan Bumi', tambahan: 'Skor akhir permainan', lulus: null }
}

export default function RiwayatNilai({ studentId }) {
  const [scores, setScores] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('semua')

  const muatData = useCallback(async () => {
    if (!studentId) {
      setLoading(false)
      setError('Sesi siswa tidak ditemukan. Silakan masuk kembali.')
      return
    }
    setLoading(true)
    setError('')
    const { data, error: err } = await supabase
      .from('student_scores')
      .select('id, activity_type, score, max_score, details, completed_at')
      .eq('student_id', studentId)
      .order('completed_at', { ascending: false })
      .limit(200)
    if (err) {
      setError('Riwayat nilai belum dapat dimuat. Periksa koneksi lalu coba lagi.')
      console.error('Gagal memuat riwayat nilai:', err.message)
      setScores([])
    } else {
      const dikenali = (data || []).filter((item) => JENIS[item.activity_type])
      setScores(dikenali)
    }
    setLoading(false)
  }, [studentId])

  useEffect(() => { muatData() }, [muatData])

  const ringkasan = useMemo(() => {
    const total = scores.length
    const persenSemua = scores.map(persenDari)
    const rata = total > 0 ? Math.round(persenSemua.reduce((a, b) => a + b, 0) / total) : 0
    const terbaik = total > 0 ? Math.max(...persenSemua) : 0
    const perJenis = URUTAN_JENIS.map((jenis) => {
      const daftar = scores.filter((s) => s.activity_type === jenis)
      const rataJenis = daftar.length
        ? Math.round(daftar.map(persenDari).reduce((a, b) => a + b, 0) / daftar.length)
        : null
      return { jenis, jumlah: daftar.length, rata: rataJenis }
    })
    const jumlahCbtSelesai = scores.filter((s) => s.activity_type === 'cbt').length
    return { total, rata, terbaik, perJenis, jumlahCbtSelesai }
  }, [scores])

  const daftarTampil = useMemo(() => {
    if (filter === 'semua') return scores
    return scores.filter((s) => s.activity_type === filter)
  }, [scores, filter])

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <section className="card-surface" style={{ padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0 }}>
            <p className="label-pill" style={{ margin: '0 0 10px 0', fontSize: 12 }}>
              <History size={14} /> Catatan Belajarku
            </p>
            <h2 style={{ margin: '0 0 8px 0', fontSize: 26, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', lineHeight: 1.25 }}>
              Riwayat Nilai
            </h2>
            <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.8, maxWidth: 640 }}>
              Semua nilai dari Game Petualangan, Bank Soal, Misi Inti Bumi, dan Ujian CBT tersimpan di sini. Nilai CBT dihitung di server dan status kelulusannya mengikuti KKM guru.
            </p>
          </div>
          <button type="button" className="btn-secondary" style={{ padding: '9px 14px', fontSize: 13, minHeight: 42 }} onClick={() => { sound.click(); muatData() }} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin-slow' : undefined} /> Muat Ulang
          </button>
        </div>

        {!loading && !error && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginTop: 18 }}>
              <div style={{ padding: 15, borderRadius: 18, background: '#FFFBF0', border: '2px solid #F0E2CD' }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#8A6A3E', textTransform: 'uppercase', letterSpacing: '.03em', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <History size={14} /> Total Aktivitas
                </div>
                <div style={{ fontFamily: 'Fredoka, sans-serif', fontSize: 30, color: '#4A2C00', lineHeight: 1.2 }}>{ringkasan.total}</div>
                <div style={{ fontSize: 12, color: '#7A5A30' }}>nilai tersimpan</div>
              </div>
              <div style={{ padding: 15, borderRadius: 18, background: '#F5EDFF', border: '2px solid #D9C2F7' }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#6B34B8', textTransform: 'uppercase', letterSpacing: '.03em', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Award size={14} /> Rata-rata
                </div>
                <div style={{ fontFamily: 'Fredoka, sans-serif', fontSize: 30, color: '#4A2C00', lineHeight: 1.2 }}>{ringkasan.rata}</div>
                <div style={{ fontSize: 12, color: '#7A5A30' }}>dari 100</div>
              </div>
              <div style={{ padding: 15, borderRadius: 18, background: '#E8F8F0', border: '2px solid #B7E8CC' }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#257A52', textTransform: 'uppercase', letterSpacing: '.03em', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Trophy size={14} /> Nilai Terbaik
                </div>
                <div style={{ fontFamily: 'Fredoka, sans-serif', fontSize: 30, color: '#4A2C00', lineHeight: 1.2 }}>{ringkasan.terbaik}</div>
                <div style={{ fontSize: 12, color: '#7A5A30' }}>dari 100</div>
              </div>
              <div style={{ padding: 15, borderRadius: 18, background: '#E9F5FF', border: '2px solid #B9DFF7' }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#1F6FA3', textTransform: 'uppercase', letterSpacing: '.03em', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ClipboardList size={14} /> Ujian CBT
                </div>
                <div style={{ fontFamily: 'Fredoka, sans-serif', fontSize: 30, color: '#4A2C00', lineHeight: 1.2 }}>{ringkasan.jumlahCbtSelesai}</div>
                <div style={{ fontSize: 12, color: '#7A5A30' }}>percobaan selesai</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginTop: 14 }}>
              {ringkasan.perJenis.map(({ jenis, jumlah, rata }) => {
                const meta = JENIS[jenis]
                const Icon = meta.icon
                return (
                  <div key={jenis} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 15, background: meta.bg, border: `2px solid ${meta.border}` }}>
                    <span style={{ width: 36, height: 36, borderRadius: 12, background: '#fff', color: meta.color, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Icon size={18} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#4A2C00' }}>{meta.label}</div>
                      <div style={{ fontSize: 12, color: '#7A5A30', fontWeight: 600 }}>
                        {jumlah > 0 ? `Rata-rata ${rata} - ${jumlah} nilai` : 'Belum ada nilai'}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </section>

      {loading && (
        <div className="card-surface" style={{ padding: 28, display: 'flex', alignItems: 'center', gap: 12, color: '#7A5A30', fontWeight: 600 }}>
          <RefreshCw size={20} className="spin-slow" /> Memuat riwayat nilai...
        </div>
      )}

      {!loading && error && (
        <div className="card-surface" style={{ padding: 24 }}>
          <p className="notice-error" style={{ margin: '0 0 14px 0' }}>{error}</p>
          <button type="button" className="btn-secondary" onClick={() => { sound.back(); muatData() }}>
            <RefreshCw size={16} /> Coba Lagi
          </button>
        </div>
      )}

      {!loading && !error && (
        <section className="card-surface" style={{ padding: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 21, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>
              Daftar Nilai
            </h3>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} role="group" aria-label="Filter jenis aktivitas">
              {[{ id: 'semua', label: 'Semua', jumlah: ringkasan.total }, ...URUTAN_JENIS.map((j) => ({ id: j, label: JENIS[j].short, jumlah: ringkasan.perJenis.find((p) => p.jenis === j)?.jumlah || 0 }))].map((tab) => {
                const aktif = filter === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => { sound.click(); setFilter(tab.id) }}
                    aria-pressed={aktif}
                    style={{
                      padding: '8px 13px', borderRadius: 999, minHeight: 38, cursor: 'pointer',
                      border: `2px solid ${aktif ? '#9B5DE5' : '#E4D5C0'}`,
                      background: aktif ? '#9B5DE5' : '#FFFBF0',
                      color: aktif ? '#fff' : '#5B4326',
                      fontFamily: 'inherit', fontWeight: 700, fontSize: 13,
                      boxShadow: aktif ? '0 3px 0 #7A3FC4' : 'none',
                    }}
                  >
                    {tab.label} ({tab.jumlah})
                  </button>
                )
              })}
            </div>
          </div>

          {daftarTampil.length === 0 ? (
            <div style={{ padding: '22px 16px', borderRadius: 16, background: '#FFFBF0', border: '2px dashed #E4D5C0', color: '#7A5A30', textAlign: 'center', display: 'grid', justifyItems: 'center', gap: 8 }}>
              <Info size={22} />
              <span>
                {scores.length === 0
                  ? 'Belum ada nilai yang tersimpan. Selesaikan salah satu aktivitas belajar untuk mulai mengisi riwayat nilaimu.'
                  : 'Belum ada nilai untuk jenis aktivitas yang dipilih.'}
              </span>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {daftarTampil.map((item) => {
                const meta = JENIS[item.activity_type]
                const Icon = meta.icon
                const rincian = rincianItem(item)
                const nilai = Number(item.score) || 0
                const maks = Number(item.max_score) || 100
                const persen = persenDari(item)
                const tuntas = persen >= 70
                return (
                  <article key={item.id} className="bs-history-row" style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', minWidth: 0, flex: 1 }}>
                      <span style={{ width: 42, height: 42, borderRadius: 13, background: meta.bg, color: meta.color, border: `2px solid ${meta.border}`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Icon size={20} />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 2 }}>
                          <span style={{ fontSize: 12, fontWeight: 800, color: meta.color, textTransform: 'uppercase', letterSpacing: '.03em' }}>{meta.label}</span>
                          {item.activity_type === 'cbt' && rincian.lulus !== null && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 9px', borderRadius: 999, fontSize: 11, fontWeight: 800, background: rincian.lulus ? '#E2F8EC' : '#FFE3E0', color: rincian.lulus ? '#257A52' : '#A63A3A', border: `2px solid ${rincian.lulus ? '#B8E8CC' : '#FFB8B0'}` }}>
                              {rincian.lulus ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                              {rincian.lulus ? 'LULUS' : 'BELUM LULUS'}
                            </span>
                          )}
                        </div>
                        <p style={{ margin: 0, fontWeight: 700, color: '#4A2C00', fontSize: 15.5, lineHeight: 1.45 }}>{rincian.utama}</p>
                        <p style={{ margin: '3px 0 0 0', fontSize: 13, color: '#7A5A30', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <CalendarDays size={14} /> {formatTanggal(item.completed_at)}
                          {rincian.tambahan ? ` - ${rincian.tambahan}` : ''}
                        </p>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0, minWidth: 92 }}>
                      <div style={{ fontFamily: 'Fredoka, sans-serif', fontWeight: 700, fontSize: 26, lineHeight: 1.1, color: item.activity_type === 'cbt' ? (rincian.lulus ? '#257A52' : '#A63A3A') : (tuntas ? '#257A52' : '#946200') }}>
                        {nilai}
                        <span style={{ fontSize: 13, color: '#8A6A3E', fontWeight: 600 }}> / {maks}</span>
                      </div>
                      <div style={{ fontSize: 12, color: '#7A5A30', fontWeight: 600 }}>{persen}%</div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
