// Empat subtopik kanonik untuk materi, Bank Soal, CBT, dan laporan guru.
export const SUBTOPICS = [
  {
    id: 'susunan',
    label: 'Pengertian dan Susunan Lapisan Bumi',
    shortLabel: 'Susunan Lapisan Bumi',
    description: 'Mengenal kerak, mantel, inti luar, dan inti dalam beserta urutannya.',
    accent: '#9B5DE5',
    soft: '#F5EDFF',
    border: '#D9C2F7',
    deep: '#6B34B8',
  },
  {
    id: 'karakteristik',
    label: 'Karakteristik Tiap Lapisan Bumi',
    shortLabel: 'Karakteristik Lapisan',
    description: 'Membandingkan suhu, wujud, tekanan, dan bahan penyusun tiap lapisan.',
    accent: '#FF8C42',
    soft: '#FFF1E4',
    border: '#FFD3AE',
    deep: '#B5541A',
  },
  {
    id: 'pergerakan',
    label: 'Pergerakan Material Mantel dan Lempeng Bumi',
    shortLabel: 'Pergerakan Mantel dan Lempeng',
    description: 'Memahami arus konveksi, pergerakan lempeng, gempa, dan gunung berapi.',
    accent: '#3C9AD9',
    soft: '#E9F5FF',
    border: '#B9DFF7',
    deep: '#1F6FA3',
  },
  {
    id: 'identifikasi',
    label: 'Mengidentifikasi dan Mengurutkan Struktur Bumi',
    shortLabel: 'Identifikasi dan Urutan Struktur',
    description: 'Mengenali ciri lapisan dan mengurutkannya dari luar ke dalam.',
    accent: '#3FAE7A',
    soft: '#E8F8F0',
    border: '#B7E8CC',
    deep: '#257A52',
  },
]

export const SUBTOPIC_LABELS = SUBTOPICS.map((s) => s.label)

export const BANK_TARGET_PER_SUBTOPIC = 10
export const CBT_TARGET_TOTAL = 40
export const CBT_TARGET_PER_SUBTOPIC = 10

export function getSubtopic(label) {
  return SUBTOPICS.find((s) => s.label === label) || SUBTOPICS[0]
}

export function isCanonicalSubtopic(label) {
  return SUBTOPIC_LABELS.includes(label)
}

const LEGACY_MAP = {
  'Susunan Lapisan Bumi': 'Pengertian dan Susunan Lapisan Bumi',
  'Karakteristik Lapisan': 'Karakteristik Tiap Lapisan Bumi',
  'Pergerakan Mantel & Lempeng': 'Pergerakan Material Mantel dan Lempeng Bumi',
}

export function normalizeSubtopicLabel(label) {
  if (SUBTOPIC_LABELS.includes(label)) return label
  return LEGACY_MAP[label] || SUBTOPICS[0].label
}
