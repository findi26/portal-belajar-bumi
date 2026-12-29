import { SUBTOPICS, SUBTOPIC_LABELS } from './curriculum.js'

export const HURUF_PILIHAN = ['A', 'B', 'C', 'D']

// Contoh mengikuti format impor CBT yang lazim: text, options, correctAnswer.
// Subtopik, pembahasan, dan tipe soal boleh ditambahkan pada setiap objek.
export const CONTOH_IMPOR_JSON = `[
  {
    "type": "multiple_choice",
    "text": "Lapisan bumi yang paling luar dan menjadi tempat kita tinggal disebut ...",
    "options": {
      "A": "Kerak bumi",
      "B": "Mantel bumi",
      "C": "Inti luar",
      "D": "Inti dalam"
    },
    "correctAnswer": "A",
    "explanation": "Kerak bumi adalah lapisan paling luar tempat manusia, hewan, dan tumbuhan hidup."
  }
]`

const ALIAS_SUBTOPIC = {
  'susunan lapisan bumi': 'Pengertian dan Susunan Lapisan Bumi',
  'pengertian susunan lapisan bumi': 'Pengertian dan Susunan Lapisan Bumi',
  'karakteristik lapisan': 'Karakteristik Tiap Lapisan Bumi',
  'pergerakan mantel & lempeng': 'Pergerakan Material Mantel dan Lempeng Bumi',
  'pergerakan mantel dan lempeng': 'Pergerakan Material Mantel dan Lempeng Bumi',
  'identifikasi dan urutan struktur': 'Mengidentifikasi dan Mengurutkan Struktur Bumi',
}

function teksAman(nilai) {
  return typeof nilai === 'string' ? nilai.trim() : ''
}

/**
 * Cocokkan nama subtopik dari JSON (label lengkap, label pendek, id, atau alias lama)
 * dengan empat subtopik kanonik kurikulum.
 */
export function cariSubtopic(nilai) {
  const teks = teksAman(nilai)
  if (!teks) return null
  const kunci = teks.toLowerCase().replace(/\s+/g, ' ')

  const cocok = SUBTOPICS.find((s) => (
    s.label.toLowerCase() === kunci
    || s.shortLabel.toLowerCase() === kunci
    || s.id.toLowerCase() === kunci
  ))
  if (cocok) return cocok.label
  return ALIAS_SUBTOPIC[kunci] || null
}

function normalisasiOpsi(mentah) {
  if (Array.isArray(mentah)) {
    if (mentah.length !== 4) return null
    const hasil = {}
    HURUF_PILIHAN.forEach((huruf, i) => {
      hasil[huruf] = String(mentah[i] ?? '').trim()
    })
    return hasil
  }
  if (!mentah || typeof mentah !== 'object') return null

  const hasil = {}
  for (const [kunciMentah, nilai] of Object.entries(mentah)) {
    const huruf = String(kunciMentah).trim().toUpperCase()
    if (HURUF_PILIHAN.includes(huruf))
      hasil[huruf] = String(nilai ?? '').trim()
  }
  return HURUF_PILIHAN.every((huruf) => Object.prototype.hasOwnProperty.call(hasil, huruf))
    ? hasil
    : null
}

function normalisasiKunci(mentah) {
  if (typeof mentah !== 'string') return ''
  const kunci = mentah.trim().toUpperCase()
  return HURUF_PILIHAN.includes(kunci) ? kunci : ''
}

const TIPE_DIDUKUNG = new Set(['', 'multiple_choice', 'multiplechoice', 'pilihan_ganda', 'pilihan ganda', 'pg'])

/**
 * Uraikan teks JSON impor soal menjadi payload siap insert ke tabel questions.
 *
 * @param {string} teks JSON array (atau objek { questions: [...] })
 * @param {{ defaultSubtopic?: string }} opsi sub_topik untuk soal yang tidak mencantumkan subtopik
 * @returns {{ items: Array<object>, errors: string[] }}
 */
export function parseImporSoal(teks, { defaultSubtopic, allowFreeSubtopic = false } = {}) {
  const subtopikDefault = allowFreeSubtopic
    ? (teksAman(defaultSubtopic) || SUBTOPIC_LABELS[0])
    : (SUBTOPIC_LABELS.includes(defaultSubtopic) ? defaultSubtopic : SUBTOPIC_LABELS[0])
  const masukan = typeof teks === 'string' ? teks.replace(/^\uFEFF/, '').trim() : ''
  if (!masukan) return { items: [], errors: ['Pilih file .json atau tempel terlebih dahulu array JSON soal yang akan diimpor.'] }

  let data
  try {
    data = JSON.parse(masukan)
  } catch (err) {
    return { items: [], errors: [`Format JSON belum valid: ${err.message}. Periksa koma, tanda kurung, dan tanda kutip.`] }
  }

  let daftar = data
  if (data && !Array.isArray(data) && typeof data === 'object') {
    if (Array.isArray(data.questions)) daftar = data.questions
    else if (Array.isArray(data.soal)) daftar = data.soal
    else if (Array.isArray(data.items)) daftar = data.items
    else if (Array.isArray(data.data)) daftar = data.data
  }
  if (!Array.isArray(daftar)) {
    return { items: [], errors: ['JSON harus berupa array soal, contoh: [{ "text": "...", "options": { ... }, "correctAnswer": "A" }].'] }
  }
  if (daftar.length === 0) return { items: [], errors: ['Array JSON belum berisi soal.'] }
  if (daftar.length > 500) return { items: [], errors: ['Maksimal 500 soal dalam satu kali impor. Pecah menjadi beberapa batch.'] }

  const items = []
  const errors = []

  daftar.forEach((mentah, i) => {
    const nomor = i + 1
    const catat = (pesan) => errors.push(`Soal ${nomor}: ${pesan}`)

    if (!mentah || typeof mentah !== 'object' || Array.isArray(mentah)) {
      catat('setiap item harus berupa objek JSON.')
      return
    }

    const tipe = teksAman(mentah.type).toLowerCase()
    if (!TIPE_DIDUKUNG.has(tipe)) {
      catat(`tipe "${teksAman(mentah.type)}" belum didukung. Gunakan "multiple_choice" atau kosongkan tipe.`)
      return
    }

    const questionText = teksAman(mentah.question_text ?? mentah.text ?? mentah.question ?? mentah.soal ?? mentah.pertanyaan)
    if (!questionText) {
      catat('teks soal wajib diisi (field "text" atau "question_text").')
      return
    }
    if (questionText.length < 10) {
      catat('teks soal minimal 10 karakter.')
      return
    }

    const options = normalisasiOpsi(mentah.options)
    if (!options) {
      catat('options wajib berisi pilihan A, B, C, dan D (objek atau array 4 teks).')
      return
    }
    const kosong = HURUF_PILIHAN.find((huruf) => !options[huruf])
    if (kosong) {
      catat(`pilihan ${kosong} masih kosong.`)
      return
    }
    const unik = new Set(HURUF_PILIHAN.map((huruf) => options[huruf].toLowerCase()))
    if (unik.size !== 4) {
      catat('keempat pilihan jawaban harus berbeda satu sama lain.')
      return
    }

    const correctAnswer = normalisasiKunci(mentah.correctAnswer ?? mentah.correct_answer ?? mentah.answer ?? mentah.kunci)
    if (!correctAnswer) {
      catat('correctAnswer wajib diisi dengan salah satu huruf A, B, C, atau D.')
      return
    }

    let subTopic = subtopikDefault
    const subtopikMentah = teksAman(mentah.sub_topic ?? mentah.subtopic ?? mentah.subTopic ?? mentah.subtopik)
    if (subtopikMentah) {
      const cocok = cariSubtopic(subtopikMentah)
      if (cocok) {
        subTopic = cocok
      } else if (allowFreeSubtopic) {
        subTopic = subtopikMentah
      } else {
        catat(`subtopik "${subtopikMentah}" tidak dikenali. Gunakan salah satu dari empat subtopik kurikulum atau kosongkan agar memakai subtopik default.`)
        return
      }
    }

    const explanation = teksAman(mentah.explanation ?? mentah.pembahasan)

    items.push({
      sub_topic: subTopic,
      question_text: questionText,
      options,
      correct_answer: correctAnswer,
      explanation,
    })
  })

  return { items, errors }
}
