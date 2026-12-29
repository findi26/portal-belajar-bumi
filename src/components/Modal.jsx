import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

/**
 * Modal serbaguna dengan dukungan tombol Escape, klik latar, dan kunci scroll.
 */
export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = 560,
  labelledBy = 'modal-judul',
}) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className="app-modal-overlay" onClick={onClose} role="presentation">
      <div
        className="app-modal-card card-surface"
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth }}
      >
        <button type="button" className="app-modal-close" onClick={onClose} aria-label="Tutup dialog">
          <X size={20} />
        </button>
        {(subtitle || title) && (
          <div style={{ paddingRight: 44 }}>
            {subtitle && (
              <p className="label-pill" style={{ margin: '0 0 10px 0', fontSize: 12 }}>
                {subtitle}
              </p>
            )}
            {title && (
              <h2 id={labelledBy} style={{ margin: 0, fontSize: 24, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', lineHeight: 1.25 }}>
                {title}
              </h2>
            )}
          </div>
        )}
        <div style={{ marginTop: title || subtitle ? 14 : 0 }}>{children}</div>
        {footer && <div className="app-modal-footer">{footer}</div>}
      </div>
    </div>,
    document.body
  )
}
