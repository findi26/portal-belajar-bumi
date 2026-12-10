import { X, Lock } from 'lucide-react'
import { Link } from 'react-router-dom'
import Molie from './Molie'
import { sound } from '../lib/sound'

export default function AuthGuardModal({ open, onClose }) {
  if (!open) return null

  const tutup = () => { sound.back(); onClose() }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Akses memerlukan akun"
      style={{
        position: 'fixed', inset: 0, zIndex: 100,
        background: 'rgba(74, 44, 0, 0.35)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 20,
      }}
      onClick={(e) => { if (e.target === e.currentTarget) tutup() }}
    >
      <div className="card-surface" style={{ maxWidth: 470, width: '100%', padding: 28, position: 'relative' }}>
        <button
          onClick={tutup}
          aria-label="Tutup"
          className="btn-ghost"
          style={{ position: 'absolute', top: 10, right: 10, padding: 8, minHeight: 44, minWidth: 44, justifyContent: 'center' }}
        >
          <X size={20} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <div style={{ width: 58, height: 58, borderRadius: 18, background: '#F6EFFF', color: '#7A3FC4', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 0 #E0D0F5', flexShrink: 0 }}>
            <Lock size={28} />
          </div>
          <div className="bob"><Molie size={62} /></div>
        </div>

        <h2 style={{ margin: '0 0 10px 0', fontSize: 27, lineHeight: 1.25, color: '#4A2C00', fontFamily: 'Fredoka, sans-serif' }}>
          Masuk dulu, yuk
        </h2>
        <p style={{ margin: '0 0 22px 0', color: '#7A5A30', fontSize: 16, lineHeight: 1.75 }}>
          Untuk membuka materi, video, simulasi, dan game, kamu perlu punya akun terlebih dahulu. Kalau sudah punya akun, silakan masuk. Kalau belum, daftar sebentar saja.
        </p>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link to="/login" className="btn-primary" style={{ textDecoration: 'none' }} onClick={() => sound.click()}>
            Masuk
          </Link>
          <Link to="/register" className="btn-secondary" style={{ textDecoration: 'none' }} onClick={() => sound.click()}>
            Daftar akun
          </Link>
        </div>
      </div>
    </div>
  )
}
