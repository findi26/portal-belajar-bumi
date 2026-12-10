// Suara sederhana memakai Web Audio API (tanpa file eksternal).
let ctx = null
let enabled = true
let lastSoundAt = 0

function getCtx() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return null
    ctx = new AudioCtx()
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function tone(freq, start, duration, type = 'sine', vol = 0.08) {
  const ac = getCtx()
  if (!ac) return
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.0001, ac.currentTime + start)
  gain.gain.exponentialRampToValueAtTime(vol, ac.currentTime + start + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + duration)
  osc.connect(gain)
  gain.connect(ac.destination)
  osc.start(ac.currentTime + start)
  osc.stop(ac.currentTime + start + duration + 0.02)
}

function tandai() {
  lastSoundAt = typeof performance !== 'undefined' ? performance.now() : Date.now()
}

export const sound = {
  setEnabled(v) { enabled = v },
  isEnabled() { return enabled },
  click() {
    if (!enabled) return
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    // Hindari suara klik ganda saat komponen sudah memutar suara sendiri.
    if (now - lastSoundAt < 90) return
    tandai()
    tone(880, 0, 0.06, 'triangle', 0.05)
    tone(1320, 0.04, 0.05, 'triangle', 0.03)
  },
  back() {
    if (!enabled) return
    tandai()
    tone(660, 0, 0.07, 'triangle', 0.05)
    tone(440, 0.05, 0.09, 'triangle', 0.04)
  },
  pick() {
    if (!enabled) return
    tandai()
    tone(520, 0, 0.05, 'sine', 0.04)
  },
  drop() {
    if (!enabled) return
    tandai()
    tone(660, 0, 0.05, 'sine', 0.05)
    tone(990, 0.04, 0.06, 'sine', 0.04)
  },
  success() {
    if (!enabled) return
    tandai()
    tone(523, 0, 0.09, 'sine', 0.06)
    tone(659, 0.08, 0.09, 'sine', 0.06)
    tone(784, 0.16, 0.14, 'sine', 0.07)
  },
  error() {
    if (!enabled) return
    tandai()
    tone(330, 0, 0.1, 'sawtooth', 0.04)
    tone(247, 0.09, 0.16, 'sawtooth', 0.045)
  },
  win() {
    if (!enabled) return
    tandai()
    tone(523, 0, 0.1, 'sine', 0.06)
    tone(659, 0.09, 0.1, 'sine', 0.06)
    tone(784, 0.18, 0.12, 'sine', 0.07)
    tone(1047, 0.28, 0.22, 'sine', 0.08)
  },
}
