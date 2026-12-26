import {
  ArrowLeft, ClipboardList, Timer, Target, ShieldCheck, Lock, Play,
  RefreshCw, CalendarDays, Info, AlertTriangle, Repeat, Save,
} from 'lucide-react'
import { formatTanggal } from '../../lib/cbt'
import { CBT_TARGET_TOTAL } from '../../lib/curriculum'

function InfoBaris({ icon: Icon, label, value }) {
  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 16, background: '#FFFBF0', border: '2px solid #F0E2CD' }}>
      <span style={{ width: 36, height: 36, borderRadius: 12, background: '#F5EDFF', color: '#6B34B8', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={18} />
      </span>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: '#8A6A3E', letterSpacing: '.03em', textTransform: 'uppercase' }}>{label}</div>
        <div style={{ fontSize: 15, fontWeight: 700, color: '#4A2C00', lineHeight: 1.5 }}>{value}</div>
      </div>
    </div>
  )
}

export default function CBTPrepare({ assessment, attemptsUsed, bestScore, starting, error, onStart, onCancel }) {
  const sisaKesempatan = Math.max(0, (assessment.max_attempts || 1) - attemptsUsed)
  const aturan = [
    `Ujian terdiri atas ${CBT_TARGET_TOTAL} soal pilihan ganda (A-D) dari empat subtopik Struktur Lapisan Bumi.`,
    `Waktu pengerjaan ${assessment.duration_minutes} menit. Timer berjalan terus dan tidak dapat dijeda.`,
    'Jawabanmu tersimpan otomatis. Jika halaman dimuat ulang, ujian dilanjutkan dari jawaban terakhir.',
    'Jika waktu habis, jawaban dikumpulkan otomatis oleh sistem.',
    `Nilai dihitung di server. Kamu dinyatakan LULUS jika nilai mencapai KKM ${assessment.kkm}.`,
    'Setelah dikumpulkan, jawaban tidak dapat diubah lagi.',
    assessment.show_explanation
      ? 'Guru mengaktifkan pembahasan, jadi kamu dapat mempelajari pembahasan setelah ujian selesai.'
      : 'Pembahasan tidak ditampilkan setelah ujian karena pengaturan guru.',
  ]

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="card-surface" style={{ padding: 24 }}>
        <button type="button" className="btn-ghost" style={{ paddingLeft: 0, marginBottom: 12, color: '#7A5A30' }} onClick={onCancel} disabled={starting}>
          <ArrowLeft size={18} /> Kembali ke Daftar Ujian
        </button>
        <p className="label-pill" style={{ margin: '0 0 10px 0', fontSize: 12 }}>
          <ClipboardList size={14} /> Persiapan Ujian CBT
        </p>
        <h2 style={{ margin: '0 0 8px 0', fontSize: 28, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', lineHeight: 1.25 }}>
          {assessment.title}
        </h2>
        {assessment.description && (
          <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.8, maxWidth: 760 }}>{assessment.description}</p>
        )}

        <div className="cbt-prep-grid" style={{ marginTop: 18 }}>
          <InfoBaris icon={Timer} label="Durasi" value={`${assessment.duration_minutes} menit`} />
          <InfoBaris icon={ClipboardList} label="Jumlah Soal" value={`${CBT_TARGET_TOTAL} soal pilihan ganda`} />
          <InfoBaris icon={Target} label="KKM" value={`${assessment.kkm}`} />
          <InfoBaris icon={Repeat} label="Kesempatan" value={`${attemptsUsed} dari ${assessment.max_attempts} kali sudah dipakai`} />
          <InfoBaris icon={CalendarDays} label="Mulai" value={formatTanggal(assessment.start_at)} />
          <InfoBaris icon={CalendarDays} label="Selesai" value={formatTanggal(assessment.end_at)} />
        </div>

        <div style={{ marginTop: 18, padding: '16px 18px', borderRadius: 18, background: '#F5EDFF', border: '2px solid #D9C2F7' }}>
          <h3 style={{ margin: '0 0 10px 0', fontSize: 19, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Info size={19} /> Aturan dan Petunjuk Pengerjaan
          </h3>
          <ol style={{ margin: 0, paddingLeft: 22, color: '#5B4326', lineHeight: 1.9, display: 'grid', gap: 4 }}>
            {aturan.map((teks) => <li key={teks}>{teks}</li>)}
          </ol>
        </div>

        <div style={{ marginTop: 16, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <span className="chip" style={{ fontSize: 13 }}><ShieldCheck size={15} /> Penilaian di server</span>
          <span className="chip" style={{ fontSize: 13 }}><Save size={15} /> Tersimpan otomatis</span>
          <span className="chip" style={{ fontSize: 13 }}><Lock size={15} /> Kunci jawaban aman</span>
          {typeof bestScore === 'number' && (
            <span className="chip" style={{ fontSize: 13 }}><Target size={15} /> Nilai terbaikmu: {bestScore}</span>
          )}
        </div>

        {error && (
          <div className="notice-error" style={{ marginTop: 16, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}

        {sisaKesempatan <= 0 && (
          <div style={{ marginTop: 16, padding: '12px 16px', borderRadius: 16, background: '#FFF3D6', border: '2px solid #F3D48E', color: '#7A5200', fontWeight: 600, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            Kesempatan mengerjakan ujian ini sudah habis. Kamu masih dapat melihat hasil pada daftar ujian.
          </div>
        )}

        <div style={{ marginTop: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button type="button" className="btn-primary" onClick={onStart} disabled={starting || sisaKesempatan <= 0}>
            {starting ? <RefreshCw size={18} className="spin-slow" /> : <Play size={18} />}
            {starting ? 'Menyiapkan soal...' : 'Mulai Ujian Sekarang'}
          </button>
          <button type="button" className="btn-secondary" onClick={onCancel} disabled={starting}>
            Batal
          </button>
        </div>
        <p style={{ margin: '12px 0 0 0', fontSize: 13, color: '#8A6A3E', lineHeight: 1.7 }}>
          Pastikan koneksi internet stabil. Timer mulai berjalan begitu kamu menekan tombol mulai.
        </p>
      </div>
    </div>
  )
}
