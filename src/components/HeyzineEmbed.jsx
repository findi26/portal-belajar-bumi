import { useState } from 'react'
import { ExternalLink, RefreshCw, BookOpen } from 'lucide-react'
import { sound } from '../lib/sound'

export default function HeyzineEmbed({ url, label, title, description }) {
  const [reloadKey, setReloadKey] = useState(0)
  const [loaded, setLoaded] = useState(false)

  const muatUlang = () => {
    sound.back()
    setLoaded(false)
    setReloadKey((k) => k + 1)
  }

  return (
    <div className="card-surface" style={{ padding: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: 14 }}>
        <div>
          <p className="label-pill" style={{ marginBottom: 8, fontSize: 12 }}>
            <BookOpen size={14} /> {label}
          </p>
          <h2 style={{ margin: 0, fontSize: 28, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>{title}</h2>
          <p style={{ margin: '6px 0 0 0', color: '#7A5A30', lineHeight: 1.8, maxWidth: 720 }}>{description}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn-secondary" onClick={muatUlang} style={{ padding: '10px 14px' }}>
            <RefreshCw size={16} /> Muat ulang
          </button>
          <a className="btn-primary" href={url} target="_blank" rel="noreferrer" style={{ padding: '12px 16px', fontSize: 15, textDecoration: 'none' }}>
            <ExternalLink size={16} /> Buka tab baru
          </a>
        </div>
      </div>

      <div style={{ position: 'relative', borderRadius: 20, overflow: 'hidden', border: '3px solid #E4D5C0', background: '#FFF8ED' }}>
        {!loaded && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7A5A30', fontWeight: 600, fontSize: 15, pointerEvents: 'none' }}>
            Memuat flipbook...
          </div>
        )}
        <iframe
          key={reloadKey}
          src={url}
          title={title}
          onLoad={() => setLoaded(true)}
          style={{ width: '100%', height: 'clamp(560px, 78vh, 840px)', border: 0, display: 'block', background: '#FFFFFF' }}
          allow="fullscreen; autoplay; clipboard-write"
          allowFullScreen
        />
      </div>

      <p style={{ margin: '12px 0 0 0', fontSize: 13, color: '#7A5A30', lineHeight: 1.7 }}>
        Gunakan tombol panah atau geser halaman flipbook untuk berpindah halaman. Jika flipbook tidak tampil, buka lewat tombol "Buka tab baru".
      </p>
    </div>
  )
}
