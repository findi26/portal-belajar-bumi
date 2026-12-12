// Suara dan musik latar memakai Web Audio API (tanpa file eksternal).
let ctx = null
let enabled = true
let lastSoundAt = 0

const MUSIC_PREF_KEY = 'portal-bumi-musik'
const MUSIC_LEVEL = 0.55

let musicEnabled = bacaPreferensiMusik()
let musicNodes = null
let musicTimer = null
let musicNextT = 0
let musicBar = 0
let musicLastNote = 2
let musicStarting = false
const musicPauseReasons = new Set()

function bacaPreferensiMusik() {
  try {
    const simpan = localStorage.getItem(MUSIC_PREF_KEY)
    if (simpan === '0') return false
    if (simpan === '1') return true
  } catch (e) {
    // localStorage bisa diblokir; pakai nilai bawaan.
  }
  return true
}

function simpanPreferensiMusik(nilai) {
  try {
    localStorage.setItem(MUSIC_PREF_KEY, nilai ? '1' : '0')
  } catch (e) {
    // Abaikan bila penyimpanan tidak tersedia.
  }
}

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

/* ---------- Mesin musik latar (sama dengan soundtrack game) ---------- */
function siapkanMusik(ac) {
  if (musicNodes) return musicNodes

  const comp = ac.createDynamicsCompressor()
  comp.threshold.value = -20
  comp.ratio.value = 5

  const master = ac.createGain()
  master.gain.value = 0.9
  master.connect(comp)
  comp.connect(ac.destination)

  // Gema lembut (delay + lowpass) supaya bunyi terasa luas.
  const fx = ac.createGain()
  const delay = ac.createDelay(1)
  const feedback = ac.createGain()
  const lowpass = ac.createBiquadFilter()
  const wet = ac.createGain()
  delay.delayTime.value = 0.27
  feedback.gain.value = 0.32
  lowpass.type = 'lowpass'
  lowpass.frequency.value = 2400
  wet.gain.value = 0.8
  fx.connect(delay)
  delay.connect(lowpass)
  lowpass.connect(feedback)
  feedback.connect(delay)
  lowpass.connect(wet)
  wet.connect(master)

  const musicGain = ac.createGain()
  musicGain.gain.value = MUSIC_LEVEL
  musicGain.connect(master)
  musicGain.connect(fx)

  const jumlahSampel = Math.floor(ac.sampleRate * 0.8)
  const noiseBuf = ac.createBuffer(1, jumlahSampel, ac.sampleRate)
  const data = noiseBuf.getChannelData(0)
  for (let i = 0; i < jumlahSampel; i += 1) data[i] = Math.random() * 2 - 1

  musicNodes = { master, fx, musicGain, noiseBuf }
  return musicNodes
}

/* Nada marimba: sinus + overtone singkat. */
function bel(freq, waktu, durasi, volume, keluaran, kirimGema) {
  const ac = ctx
  if (!ac) return
  const nodes = musicNodes
  if (!nodes) return
  const gain = ac.createGain()
  const osc = ac.createOscillator()
  const osc2 = ac.createOscillator()
  const gain2 = ac.createGain()
  osc.frequency.value = freq
  osc2.frequency.value = freq * 3.98
  gain.gain.setValueAtTime(0.0001, waktu)
  gain.gain.exponentialRampToValueAtTime(volume, waktu + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, waktu + durasi)
  gain2.gain.setValueAtTime(0.3, waktu)
  gain2.gain.exponentialRampToValueAtTime(0.0001, waktu + durasi * 0.2)
  osc.connect(gain)
  osc2.connect(gain2)
  gain2.connect(gain)
  gain.connect(keluaran || nodes.musicGain)
  if (kirimGema) {
    const send = ac.createGain()
    send.gain.value = kirimGema
    gain.connect(send)
    send.connect(nodes.fx)
  }
  osc.start(waktu)
  osc2.start(waktu)
  osc.stop(waktu + durasi + 0.05)
  osc2.stop(waktu + durasi + 0.05)
}

function pad(freq, waktu, durasi) {
  const ac = ctx
  if (!ac || !musicNodes) return
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  const lowpass = ac.createBiquadFilter()
  osc.type = 'triangle'
  osc.frequency.value = freq
  lowpass.type = 'lowpass'
  lowpass.frequency.value = 900
  gain.gain.setValueAtTime(0.0001, waktu)
  gain.gain.linearRampToValueAtTime(0.035, waktu + 0.9)
  gain.gain.linearRampToValueAtTime(0.0001, waktu + durasi)
  osc.connect(lowpass)
  lowpass.connect(gain)
  gain.connect(musicNodes.musicGain)
  osc.start(waktu)
  osc.stop(waktu + durasi + 0.05)
}

// Progresi C - Am - F - G, bas lembut, pad hangat, melodi pentatonik acak.
const BAR = 2.8
const CHORDS = [
  [261.63, 329.63, 392],
  [220, 261.63, 329.63],
  [174.61, 220, 261.63],
  [196, 246.94, 293.66],
]
const BASS = [130.81, 110, 87.31, 98]
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66]

function jadwalkanBar(waktu) {
  const indeks = musicBar % 4
  const langkah = BAR / 8
  CHORDS[indeks].forEach((freq) => pad(freq, waktu, BAR + 0.8))
  bel(BASS[indeks], waktu, 1.4, 0.1, null)
  bel(BASS[indeks], waktu + BAR / 2, 1.1, 0.07, null)
  for (let k = 0; k < 8; k += 1) {
    if (Math.random() < 0.4) continue
    musicLastNote = Math.max(0, Math.min(SCALE.length - 1, musicLastNote + Math.floor(Math.random() * 5) - 2))
    bel(SCALE[musicLastNote], waktu + k * langkah, 1, 0.055, null)
  }
  musicBar += 1
}

function musikBolehBerbunyi() {
  if (!musicEnabled) return false
  if (musicPauseReasons.size > 0) return false
  if (typeof document !== 'undefined' && document.hidden) return false
  return true
}

function detakMusik() {
  const ac = ctx
  if (!ac || !musicNodes) return
  const berbunyi = musikBolehBerbunyi()
  musicNodes.musicGain.gain.setTargetAtTime(berbunyi ? MUSIC_LEVEL : 0, ac.currentTime, 0.15)
  if (!berbunyi) {
    musicNextT = ac.currentTime + 0.3
    return
  }
  if (musicNextT < ac.currentTime) musicNextT = ac.currentTime + 0.1
  while (musicNextT < ac.currentTime + 1.5) {
    jadwalkanBar(musicNextT)
    musicNextT += BAR
  }
}

function startMusic() {
  if (!musikBolehBerbunyi() || musicTimer || musicStarting) return
  musicStarting = true
  const ac = getCtx()
  if (!ac) {
    musicStarting = false
    return
  }
  siapkanMusik(ac)
  musicStarting = false
  if (musicTimer) return
  musicNextT = ac.currentTime + 0.15
  musicTimer = setInterval(detakMusik, 300)
  detakMusik()
}

function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer)
    musicTimer = null
  }
  if (ctx && musicNodes) {
    musicNodes.musicGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12)
  }
}

function pauseMusic(alasan) {
  if (!alasan) return
  musicPauseReasons.add(alasan)
  if (ctx && musicNodes) {
    musicNodes.musicGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12)
  }
}

function resumeMusic(alasan) {
  if (alasan) musicPauseReasons.delete(alasan)
  if (musicEnabled && musicPauseReasons.size === 0) startMusic()
}

function setMusicEnabled(nilai) {
  musicEnabled = Boolean(nilai)
  simpanPreferensiMusik(musicEnabled)
  if (musicEnabled) startMusic()
  else stopMusic()
}

// Dipanggil pada gestur pertama pengguna agar browser mengizinkan audio.
function unlockMusic() {
  if (!musicEnabled) return
  // Sentuh AudioContext langsung di dalam gestur, termasuk saat timer sudah ada
  // tetapi konteks masih suspended (misalnya setelah keluar dari iframe game).
  const ac = getCtx()
  if (ac && ac.state === 'suspended') ac.resume()
  startMusic()
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && musicEnabled) startMusic()
  })
}

export const sound = {
  setEnabled(v) { enabled = v },
  isEnabled() { return enabled },

  startMusic,
  stopMusic,
  pauseMusic,
  resumeMusic,
  unlockMusic,
  setMusicEnabled,
  isMusicEnabled() { return musicEnabled },
  isMusicPlaying() { return Boolean(musicTimer) && musikBolehBerbunyi() },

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
