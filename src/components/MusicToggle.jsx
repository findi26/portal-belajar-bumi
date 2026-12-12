import { useEffect, useState } from 'react'
import { Music2, VolumeX } from 'lucide-react'
import { sound } from '../lib/sound'

/**
 * Tombol musik latar global.
 * - Preferensi disimpan di localStorage.
 * - Musik baru dimulai setelah gestur pertama pengguna (aturan autoplay browser).
 * - Otomatis berhenti saat tab tidak aktif, game, atau video sedang dipakai.
 */
export default function MusicToggle() {
  const [aktif, setAktif] = useState(() => sound.isMusicEnabled())

  useEffect(() => {
    const bukaAudio = () => {
      if (sound.isMusicEnabled()) sound.unlockMusic()
    }
    document.addEventListener('pointerdown', bukaAudio, true)
    document.addEventListener('keydown', bukaAudio, true)
    return () => {
      document.removeEventListener('pointerdown', bukaAudio, true)
      document.removeEventListener('keydown', bukaAudio, true)
    }
  }, [])

  const ganti = () => {
    const berikut = !aktif
    setAktif(berikut)
    sound.setMusicEnabled(berikut)
    if (berikut) sound.click()
    else sound.back()
  }

  return (
    <button
      type="button"
      className={`music-toggle${aktif ? ' is-on' : ' is-off'}`}
      onClick={ganti}
      aria-pressed={aktif}
      aria-label={aktif ? 'Matikan musik latar' : 'Nyalakan musik latar'}
      title={aktif ? 'Matikan musik latar' : 'Nyalakan musik latar'}
      data-sound="custom"
    >
      <span className="music-toggle-icon" aria-hidden="true">
        {aktif ? <Music2 size={17} /> : <VolumeX size={17} />}
      </span>
      <span className="music-toggle-label">{aktif ? 'Musik aktif' : 'Musik mati'}</span>
    </button>
  )
}
