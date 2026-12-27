// Pembantu bersama untuk ujian CBT dan laporan guru.

export const ASSESSMENT_STATUS = {
  draft: { label: 'Draft', bg: '#F3EAE0', color: '#7A5A30', border: '#E4D5C0' },
  published: { label: 'Dipublikasikan', bg: '#E2F8EC', color: '#257A52', border: '#B8E8CC' },
  closed: { label: 'Ditutup', bg: '#FFE3E0', color: '#A63A3A', border: '#FFB8B0' },
}

export function statusLabel(status) {
  return ASSESSMENT_STATUS[status]?.label || status || '-'
}

export function phaseOf(assessment, now = Date.now()) {
  if (!assessment) return 'draft'
  if (assessment.status === 'draft') return 'draft'
  if (assessment.status === 'closed') return 'closed'
  const start = new Date(assessment.start_at).getTime()
  const end = new Date(assessment.end_at).getTime()
  if (Number.isFinite(start) && now < start) return 'upcoming'
  if (Number.isFinite(end) && now > end) return 'ended'
  return 'active'
}

export function parseTanggal(value) {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

export function formatTanggal(value, withTime = true) {
  const d = parseTanggal(value)
  if (!d) return '-'
  const opts = withTime
    ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: '2-digit', month: 'short', year: 'numeric' }
  return new Intl.DateTimeFormat('id-ID', opts).format(d)
}

export function formatDurasi(detik) {
  const total = Math.max(0, Math.floor(Number(detik) || 0))
  const jam = Math.floor(total / 3600)
  const menit = Math.floor((total % 3600) / 60)
  const sisa = total % 60
  const mm = String(menit).padStart(2, '0')
  const ss = String(sisa).padStart(2, '0')
  return jam > 0 ? `${jam}:${mm}:${ss}` : `${mm}:${ss}`
}

export function keDateTimeLocal(value) {
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function dariDateTimeLocal(value) {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

export function hitungStatistik(attempts, fallbackKkm = 75) {
  const selesai = (attempts || []).filter((a) => a.status === 'submitted' && typeof a.score === 'number')
  const terbaik = new Map()
  for (const a of selesai) {
    const kunci = a.student_id || a.id
    const lama = terbaik.get(kunci)
    const waktuBaru = new Date(a.submitted_at || a.started_at || 0).getTime()
    const waktuLama = lama ? new Date(lama.submitted_at || lama.started_at || 0).getTime() : -1
    if (!lama || a.score > lama.score || (a.score === lama.score && waktuBaru > waktuLama)) {
      terbaik.set(kunci, a)
    }
  }
  const daftar = [...terbaik.values()]
  const kkmDari = (a) => (typeof a.kkm === 'number' ? a.kkm : fallbackKkm)
  const lulus = daftar.filter((a) => (typeof a.passed === 'boolean' ? a.passed : a.score >= kkmDari(a))).length
  const nilai = daftar.map((a) => a.score)
  const total = daftar.length
  const jumlah = nilai.reduce((acc, n) => acc + n, 0)
  const rata = total ? jumlah / total : 0

  // Median dan simpangan baku dihitung dari nilai terbaik setiap siswa (data populasi peserta).
  const urut = [...nilai].sort((a, b) => a - b)
  const medianMentah = !total
    ? 0
    : (total % 2 === 1 ? urut[Math.floor(total / 2)] : (urut[total / 2 - 1] + urut[total / 2]) / 2)
  const varians = total ? nilai.reduce((acc, n) => acc + (n - rata) ** 2, 0) / total : 0

  return {
    totalParticipants: total,
    totalAttempts: selesai.length,
    lulus,
    belumLulus: total - lulus,
    avg: Math.round(rata * 10) / 10,
    median: Math.round(medianMentah * 10) / 10,
    stdDev: Math.round(Math.sqrt(varians) * 10) / 10,
    highest: total ? Math.max(...nilai) : 0,
    lowest: total ? Math.min(...nilai) : 0,
    passPercent: total ? Math.round((lulus / total) * 100) : 0,
  }
}

export const RENTANG_NILAI = [
  { label: '< 60', min: 0, max: 59 },
  { label: '60-69', min: 60, max: 69 },
  { label: '70-79', min: 70, max: 79 },
  { label: '80-89', min: 80, max: 89 },
  { label: '90-100', min: 90, max: 100 },
]

export function distribusiNilai(attempts) {
  // Gunakan nilai terbaik setiap siswa agar grafik tidak menggandakan satu siswa.
  const terbaik = new Map()
  for (const a of attempts || []) {
    if (a.status !== 'submitted' || typeof a.score !== 'number') continue
    const kunci = a.student_id || a.id
    const lama = terbaik.get(kunci)
    if (!lama || a.score > lama.score) terbaik.set(kunci, a)
  }
  const nilai = [...terbaik.values()].map((a) => a.score)
  return RENTANG_NILAI.map((r) => ({
    label: r.label,
    count: nilai.filter((n) => n >= r.min && n <= r.max).length,
  }))
}

// Tingkat kesukaran butir mengikuti indeks kesukaran klasik:
// 71-100% benar = Mudah, 41-70% = Sedang, 0-40% = Sukar.
export function klasifikasiKesukaran(persenBenar) {
  const angka = Number(persenBenar) || 0
  if (angka >= 71) return 'Mudah'
  if (angka >= 41) return 'Sedang'
  return 'Sukar'
}

/**
 * Gabungkan hasil review (cbt_get_result) dari nilai terbaik setiap siswa
 * menjadi ringkasan per butir soal: jumlah pengerjakan, persen benar, dan tingkat kesukaran.
 *
 * @param {Array<Array<object>>} daftarReview
 */
export function analisisButirSoal(daftarReview = []) {
  const peta = new Map()
  for (const review of daftarReview || []) {
    if (!Array.isArray(review)) continue
    for (const item of review) {
      const kunci = item?.id || item?.question_text
      if (!kunci) continue
      if (!peta.has(kunci)) {
        peta.set(kunci, {
          id: item.id || null,
          tipe: 'Pilihan Ganda',
          sub_topic: item.sub_topic || '',
          question_text: item.question_text || '',
          total: 0,
          benar: 0,
        })
      }
      const baris = peta.get(kunci)
      baris.total += 1
      if (item.is_correct) baris.benar += 1
    }
  }
  return [...peta.values()]
    .map((baris) => {
      const persen = baris.total ? Math.round((baris.benar / baris.total) * 100) : 0
      return { ...baris, percent: persen, difficulty: klasifikasiKesukaran(persen) }
    })
    .map((baris, i) => ({ ...baris, no: i + 1 }))
}

function escCsv(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`
}

export function unduhCsv(namaBerkas, headers, rows) {
  const csv = [headers, ...rows].map((line) => line.map(escCsv).join(',')).join('\r\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = namaBerkas.endsWith('.csv') ? namaBerkas : `${namaBerkas}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function escHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function unduhExcel(namaBerkas, headers, rows, judul = 'Hasil Ujian') {
  const thead = headers.map((h) => `<th>${escHtml(h)}</th>`).join('')
  const tbody = rows.map((row) => `<tr>${row.map((c) => `<td>${escHtml(c)}</td>`).join('')}</tr>`).join('')
  const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8" /><style>table{border-collapse:collapse}th,td{border:1px solid #999;padding:6px;font-family:Calibri,sans-serif;font-size:11pt}th{background:#EDE4FF;font-weight:bold}h1{font-family:Calibri,sans-serif;font-size:14pt}</style></head><body><h1>${escHtml(judul)}</h1><table><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table></body></html>`
  const blob = new Blob(['\uFEFF' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = namaBerkas.endsWith('.xls') ? namaBerkas : `${namaBerkas}.xls`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function pesanErrorCbt(error, fallback = 'Terjadi kesalahan pada layanan CBT.') {
  if (!error) return fallback
  const pesan = String(error.message || error)
  if (/could not find the table|cbt_assessments|schema cache/i.test(pesan)) {
    return 'Fitur CBT belum aktif di database. Jalankan migrasi SQL terbaru terlebih dahulu.'
  }
  if (/function .* does not exist|schema cache/i.test(pesan)) {
    return 'Fungsi CBT belum tersedia di database. Jalankan migrasi SQL terbaru terlebih dahulu.'
  }
  return pesan || fallback
}
