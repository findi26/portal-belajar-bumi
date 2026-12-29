import { SUBTOPICS, SUBTOPIC_LABELS } from './curriculum.js'

export const HURUF_PILIHAN = ['A', 'B', 'C', 'D']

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
  if (typeof nilai === 'string') return nilai.trim()
  if (typeof nilai === 'number') return String(nilai).trim()
  return ''
}

function bersihkanTeksJson(mentah) {
  if (typeof mentah !== 'string') return ''
  let teks = mentah.replace(/^\uFEFF/, '').trim()
  // Dukung teks hasil salin dari blok kode Markdown ```json ... ```
  const matchFence = teks.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  if (matchFence) teks = matchFence[1].trim()
  return teks
}

/**
 * Cocokkan nama subtopik dari JSON dengan empat subtopik kanonik kurikulum.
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
  if (ALIAS_SUBTOPIC[kunci]) return ALIAS_SUBTOPIC[kunci]

  // Pencocokan kata kunci ringan untuk variasi judul dari file luar
  if (kunci.includes('pengertian') || kunci.includes('susunan')) return SUBTOPIC_LABELS[0]
  if (kunci.includes('karakteristik')) return SUBTOPIC_LABELS[1]
  if (kunci.includes('pergerakan') || kunci.includes('konveksi') || kunci.includes('lempeng')) return SUBTOPIC_LABELS[2]
  if (kunci.includes('mengidentifikasi') || kunci.includes('mengurutkan') || kunci.includes('urutan')) return SUBTOPIC_LABELS[3]
  return null
}

function normalisasiOpsi(mentah) {
  if (Array.isArray(mentah)) {
    if (mentah.length !== 4) return null
    const hasil = {}
    mentah.forEach((item, i) => {
      if (item && typeof item === 'object') {
        const hurufObj = teksAman(item.key ?? item.label ?? item.id ?? item.option).toUpperCase().slice(0, 1)
        const isiObj = teksAman(item.text ?? item.value ?? item.content ?? item.label_text ?? item.jawaban)
        const huruf = HURUF_PILIHAN.includes(hurufObj) ? hurufObj : HURUF_PILIHAN[i]
        hasil[huruf] = isiObj
      } else {
        hasil[HURUF_PILIHAN[i]] = String(item ?? '').trim().replace(/^[A-Da-d][\.\)]\s*/, '')
      }
    })
    return HURUF_PILIHAN.every((huruf) => Object.prototype.hasOwnProperty.call(hasil, huruf))
      ? hasil
      : null
  }
  if (!mentah || typeof mentah !== 'object') return null

  const hasil = {}
  for (const [kunciMentah, nilai] of Object.entries(mentah)) {
    const huruf = String(kunciMentah).trim().toUpperCase().slice(0, 1)
    if (HURUF_PILIHAN.includes(huruf)) {
      hasil[huruf] = (nilai && typeof nilai === 'object')
        ? teksAman(nilai.text ?? nilai.value ?? nilai.content)
        : String(nilai ?? '').trim()
    }
  }
  return HURUF_PILIHAN.every((huruf) => Object.prototype.hasOwnProperty.call(hasil, huruf))
    ? hasil
    : null
}

function normalisasiKunci(mentah) {
  if (typeof mentah === 'number' && Number.isInteger(mentah) && mentah >= 0 && mentah < 4) {
    return HURUF_PILIHAN[mentah]
  }
  if (typeof mentah !== 'string') return ''
  const bersih = mentah.trim().toUpperCase()
  if (HURUF_PILIHAN.includes(bersih)) return bersih
  // Dukung format "A. Kerak bumi", "A) Kerak", atau "Pilihan B"
  const m = bersih.match(/^(?:PILIHAN\s+|OPSI\s+)?([A-D])(?:[\.\)\:\s]|$)/)
  return m ? m[1] : ''
}

const TIPE_DIDUKUNG = new Set(['', 'multiple_choice', 'multiplechoice', 'pilihan_ganda', 'pilihan ganda', 'pg', 'mcq'])

/**
 * Uraikan teks JSON impor soal menjadi payload siap insert ke tabel questions.
 */
export function parseImporSoal(teks, { defaultSubtopic, allowFreeSubtopic = false } = {}) {
  const subtopikDefault = allowFreeSubtopic
    ? (teksAman(defaultSubtopic) || SUBTOPIC_LABELS[0])
    : (SUBTOPIC_LABELS.includes(defaultSubtopic) ? defaultSubtopic : SUBTOPIC_LABELS[0])
  const masukan = bersihkanTeksJson(teks)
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
    else if (data.text || data.question_text || data.question || data.pertanyaan || data.soal) daftar = [data]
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

    const questionText = teksAman(mentah.question_text ?? mentah.text ?? mentah.question ?? mentah.soal ?? mentah.pertanyaan ?? mentah.q)
    if (!questionText) {
      catat('teks soal wajib diisi (field "text" atau "question_text").')
      return
    }
    if (questionText.length < 5) {
      catat('teks soal minimal 5 karakter.')
      return
    }

    const options = normalisasiOpsi(mentah.options ?? mentah.choices ?? mentah.pilihan ?? mentah.opsi ?? mentah.answers)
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

    const correctAnswer = normalisasiKunci(
      mentah.correctAnswer ?? mentah.correct_answer ?? mentah.answer ?? mentah.kunci ?? mentah.kunci_jawaban ?? mentah.jawaban ?? mentah.a
    )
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
        subTopic = subtopikDefault
      }
    }

    const explanation = teksAman(mentah.explanation ?? mentah.pembahasan ?? mentah.penjelasan ?? mentah.reason ?? mentah.rationale)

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
