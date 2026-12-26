import {
  ArrowLeft, CheckCircle2, XCircle, Trophy, Target, Lock, RefreshCw,
  Repeat, CalendarDays, Lightbulb, AlertTriangle, ShieldCheck,
} from 'lucide-react'
import { formatTanggal } from '../../lib/cbt'

const HURUF = ['A', 'B', 'C', 'D']

export default function CBTResult({ result, onBack, onRetry, autoSubmitted = false }) {
  const lulus = Boolean(result.passed)
  const review = Array.isArray(result.review) ? result.review : []
  const canReview = Boolean(result.can_review) && result.review !== null

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="card-surface" style={{ padding: 24 }}>
        <button type="button" className="btn-ghost" style={{ paddingLeft: 0, marginBottom: 12, color: '#7A5A30' }} onClick={onBack}>
          <ArrowLeft size={18} /> Kembali ke Daftar Ujian
        </button>

        {autoSubmitted && (
          <div style={{ marginBottom: 14, padding: '12px 16px', borderRadius: 16, background: '#FFF3D6', border: '2px solid #F3D48E', color: '#7A5200', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0 }} />
            Waktu ujian habis. Jawabanmu dikumpulkan otomatis oleh sistem.
          </div>
        )}

        <div className="bs-result-head">
          <div
            className="bs-score-circle pop-in"
            style={{
              background: lulus ? '#E2F8EC' : '#FFE3E0',
              borderColor: lulus ? '#8ED9B0' : '#FFB8B0',
              color: lulus ? '#257A52' : '#A63A3A',
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase' }}>Nilai CBT</span>
            <span style={{ fontSize: 54, fontFamily: 'Fredoka, sans-serif', lineHeight: 1 }}>{result.score ?? 0}</span>
            <span style={{ fontSize: 13, fontWeight: 700 }}>dari 100</span>
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <p style={{ margin: '0 0 6px 0', fontSize: 12, fontWeight: 800, color: '#6B34B8', letterSpacing: '.04em', textTransform: 'uppercase' }}>
              Hasil Ujian CBT
            </p>
            <h2 style={{ margin: '0 0 8px 0', fontSize: 28, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', lineHeight: 1.25 }}>
              {result.title}
            </h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 999, fontSize: 14, fontWeight: 800, background: lulus ? '#4CC38A' : '#FF6B5E', color: '#fff', boxShadow: lulus ? '0 4px 0 #339E6C' : '0 4px 0 #D94C41' }}>
                {lulus ? <Trophy size={16} /> : <AlertTriangle size={16} />}
                {lulus ? 'LULUS' : 'BELUM LULUS'}
              </span>
              <span className="chip" style={{ fontSize: 13 }}><Target size={15} /> KKM {result.kkm}</span>
              <span className="chip" style={{ fontSize: 13 }}><Repeat size={15} /> Percobaan ke-{result.attempt_number} dari {result.max_attempts}</span>
              <span className="chip" style={{ fontSize: 13 }}><ShieldCheck size={15} /> Jawaban terkunci</span>
            </div>
            <p style={{ margin: '0 0 12px 0', color: '#7A5A30', lineHeight: 1.8 }}>
              {lulus
                ? `Selamat, ${result.student_name || 'kamu'}! Nilaimu sudah mencapai KKM. Pertahankan semangat belajarmu.`
                : 'Nilaimu belum mencapai KKM. Jangan menyerah, pelajari kembali materinya lalu coba lagi jika kesempatan masih ada.'}
            </p>

            <div className="cbt-result-stats">
              <div>
                <span>Jawaban benar</span>
                <strong>{result.correct_count ?? 0} / {result.total_questions ?? 0}</strong>
              </div>
              <div>
                <span>KKM</span>
                <strong>{result.kkm}</strong>
              </div>
              <div>
                <span>Dikumpulkan</span>
                <strong style={{ fontSize: 14 }}>{formatTanggal(result.submitted_at)}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
              {onRetry && (
                <button type="button" className="btn-primary" onClick={onRetry}>
                  <RefreshCw size={17} /> Coba Lagi
                </button>
              )}
              <button type="button" className={onRetry ? 'btn-secondary' : 'btn-primary'} onClick={onBack}>
                <ArrowLeft size={17} /> Kembali ke Daftar Ujian
              </button>
            </div>
          </div>
        </div>
      </div>

      {canReview ? (
        <div className="card-surface" style={{ padding: 22 }}>
          <h3 style={{ margin: '0 0 4px 0', fontSize: 22, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Lightbulb size={21} /> Pembahasan Jawaban
          </h3>
          <p style={{ margin: '0 0 16px 0', color: '#7A5A30', fontSize: 14 }}>
            Guru mengaktifkan pembahasan untuk ujian ini. Pelajari kembali soal yang belum tepat, ya.
          </p>
          {review.length === 0 ? (
            <p style={{ margin: 0, color: '#7A5A30' }}>Tidak ada data pembahasan untuk percobaan ini.</p>
          ) : (
            <div style={{ display: 'grid', gap: 16 }}>
              {review.map((item, idx) => {
                const benar = Boolean(item.is_correct)
                const urutan = item.option_order?.length ? item.option_order : HURUF
                return (
                  <div key={item.id} style={{ border: `2px solid ${benar ? '#B8E8CC' : '#FFC9C3'}`, borderRadius: 18, padding: 18, background: benar ? '#F6FDF9' : '#FFF8F7' }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
                      <span style={{ minWidth: 34, height: 34, borderRadius: 12, background: benar ? '#4CC38A' : '#FF6B5E', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, flexShrink: 0 }}>
                        {item.number || idx + 1}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ margin: '0 0 4px 0', fontSize: 12, fontWeight: 800, color: '#8A6A3E' }}>{item.sub_topic}</p>
                        <p style={{ margin: 0, color: '#4A2C00', lineHeight: 1.75, fontWeight: 600 }}>{item.question_text}</p>
                      </div>
                      <span style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13, fontWeight: 700, color: benar ? '#257A52' : '#A63A3A' }}>
                        {benar ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
                        {benar ? 'Benar' : 'Salah'}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
                      {urutan.map((key) => {
                        const teks = item.options?.[key]
                        if (!teks) return null
                        const kunci = item.correct_answer === key
                        const dipilih = item.selected_answer === key
                        let cls = 'bs-review-option'
                        if (kunci) cls += ' correct'
                        else if (dipilih) cls += ' wrong'
                        return (
                          <div key={key} className={cls}>
                            <strong style={{ minWidth: 20 }}>{key}.</strong>
                            <span style={{ flex: 1 }}>{teks}</span>
                            {kunci && <span style={{ fontSize: 12, fontWeight: 800, color: '#257A52' }}>Kunci Jawaban</span>}
                            {dipilih && <span style={{ fontSize: 12, fontWeight: 800, color: kunci ? '#257A52' : '#A63A3A' }}>Jawabanmu</span>}
                          </div>
                        )
                      })}
                    </div>

                    <div style={{ marginTop: 12, padding: '12px 14px', borderRadius: 14, background: '#FFF8ED', border: '2px solid #F0E2CD' }}>
                      <p style={{ margin: 0, fontSize: 13, color: '#7A5A30', fontWeight: 700 }}>
                        {item.selected_answer ? `Jawabanmu: ${item.selected_answer}. ${item.options?.[item.selected_answer] || ''}` : 'Kamu tidak memilih jawaban pada soal ini.'}
                      </p>
                      <p style={{ margin: '6px 0 0 0', fontSize: 14, color: '#4A2C00', lineHeight: 1.75 }}>
                        <strong>Pembahasan:</strong> {item.explanation || 'Belum ada pembahasan untuk soal ini.'}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="card-cream" style={{ padding: 22, display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <span style={{ width: 44, height: 44, borderRadius: 14, background: '#F3EAE0', color: '#7A5A30', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Lock size={22} />
          </span>
          <div>
            <h3 style={{ margin: '0 0 6px 0', fontSize: 20, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Pembahasan tidak ditampilkan</h3>
            <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.8 }}>
              Guru tidak mengaktifkan opsi tampilkan pembahasan untuk ujian ini. Kamu tetap dapat melihat nilai akhir dan status kelulusanmu di atas.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
