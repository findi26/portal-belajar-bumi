import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Plus, Pencil, Trash2, RefreshCw, Search, CheckCircle2, AlertTriangle,
  Save, Info, ListChecks, MessageSquareText, Upload, ClipboardPaste, FileJson,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { sound } from '../../lib/sound'
import {
  SUBTOPICS, SUBTOPIC_LABELS, BANK_TARGET_PER_SUBTOPIC, CBT_TARGET_PER_SUBTOPIC,
  CBT_TARGET_TOTAL, getSubtopic,
} from '../../lib/curriculum'
import { CONTOH_IMPOR_JSON, parseImporSoal } from '../../lib/questionImport'
import Modal from '../Modal'

const HURUF = ['A', 'B', 'C', 'D']

function formKosong(subtopic) {
  return {
    sub_topic: subtopic || SUBTOPIC_LABELS[0],
    question_text: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correct_answer: 'A',
    explanation: '',
  }
}

function pesanGalatDb(err, fallback) {
  if (!err) return fallback
  const pesan = String(err.message || '')
  if (/questions_category_check|category.*check/i.test(pesan)) {
    return 'Database belum mendukung kategori soal ini. Jalankan migrasi SQL terbaru terlebih dahulu.'
  }
  if (/Subtopik soal tidak sesuai kurikulum/i.test(pesan)) {
    return 'Subtopik soal tidak sesuai kurikulum. Gunakan salah satu dari empat subtopik standar.'
  }
  if (/terpasang pada ujian CBT/i.test(pesan)) {
    return 'Soal ini terpasang pada ujian CBT yang sudah dipublikasikan atau ditutup sehingga tidak dapat diubah atau dihapus.'
  }
  if (/row-level security|permission denied/i.test(pesan)) {
    return 'Akun guru tidak memiliki izin untuk tindakan ini.'
  }
  if (err.code === '23503') {
    return 'Soal tidak dapat dihapus karena masih dipakai dalam ujian CBT. Keluarkan soal dari ujian berstatus Draft terlebih dahulu.'
  }
  return fallback
}

export default function QuestionManagement({ teacherId, category, title, description, onChanged }) {
  const isCbt = category === 'cbt'
  const targetPerSubtopic = isCbt ? CBT_TARGET_PER_SUBTOPIC : BANK_TARGET_PER_SUBTOPIC
  const targetTotal = isCbt ? CBT_TARGET_TOTAL : SUBTOPICS.length * BANK_TARGET_PER_SUBTOPIC

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [filterSubtopic, setFilterSubtopic] = useState('semua')
  const [search, setSearch] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(formKosong())
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const [importOpen, setImportOpen] = useState(false)
  const [importText, setImportText] = useState('')
  const [importFileName, setImportFileName] = useState('')
  const [importSubtopic, setImportSubtopic] = useState(SUBTOPIC_LABELS[0])
  const [importError, setImportError] = useState('')
  const [importErrors, setImportErrors] = useState([])
  const [importing, setImporting] = useState(false)
  const fileInputRef = useRef(null)

  const muatData = useCallback(async () => {
    setLoading(true)
    setError('')
    const { data, error: err } = await supabase
      .from('questions')
      .select('id, sub_topic, question_text, options, correct_answer, explanation, created_at')
      .eq('category', category)
      .order('created_at', { ascending: false })
    if (err) {
      setError(pesanGalatDb(err, 'Gagal memuat daftar soal. Periksa koneksi lalu coba lagi.'))
      console.error('Gagal memuat soal guru:', err.message)
      setItems([])
    } else {
      setItems(data || [])
    }
    setLoading(false)
  }, [category])

  useEffect(() => { muatData() }, [muatData])

  useEffect(() => {
    setFilterSubtopic('semua')
    setSearch('')
    setMsg('')
    setFormOpen(false)
    setEditing(null)
    setImportOpen(false)
    setImportError('')
    setImportErrors([])
  }, [category])

  const perSubtopic = useMemo(() => {
    const peta = Object.fromEntries(SUBTOPIC_LABELS.map((label) => [label, []]))
    for (const q of items) {
      if (peta[q.sub_topic]) peta[q.sub_topic].push(q)
    }
    return peta
  }, [items])

  const jumlahLengkap = SUBTOPICS.filter((s) => (perSubtopic[s.label]?.length || 0) >= targetPerSubtopic).length
  const totalKurang = SUBTOPICS.reduce((acc, s) => acc + Math.max(0, targetPerSubtopic - (perSubtopic[s.label]?.length || 0)), 0)

  const daftarTampil = useMemo(() => {
    let hasil = items
    if (filterSubtopic !== 'semua') hasil = hasil.filter((q) => q.sub_topic === filterSubtopic)
    const kata = search.trim().toLowerCase()
    if (kata) {
      hasil = hasil.filter((q) => {
        const teks = `${q.question_text || ''} ${q.options?.A || ''} ${q.options?.B || ''} ${q.options?.C || ''} ${q.options?.D || ''} ${q.explanation || ''}`.toLowerCase()
        return teks.includes(kata)
      })
    }
    return hasil
  }, [items, filterSubtopic, search])

  const bukaFormTambah = () => {
    sound.click()
    setEditing(null)
    setForm(formKosong(filterSubtopic !== 'semua' ? filterSubtopic : undefined))
    setFormError('')
    setFormOpen(true)
  }

  const bukaFormEdit = (q) => {
    sound.click()
    setEditing(q)
    setForm({
      sub_topic: SUBTOPIC_LABELS.includes(q.sub_topic) ? q.sub_topic : SUBTOPIC_LABELS[0],
      question_text: q.question_text || '',
      optionA: q.options?.A || '',
      optionB: q.options?.B || '',
      optionC: q.options?.C || '',
      optionD: q.options?.D || '',
      correct_answer: q.correct_answer || 'A',
      explanation: q.explanation || '',
    })
    setFormError('')
    setFormOpen(true)
  }

  const tutupForm = () => {
    if (saving) return
    setFormOpen(false)
    setEditing(null)
    setFormError('')
  }

  const validasiForm = () => {
    const teks = form.question_text.trim()
    if (teks.length < 10) return 'Teks soal minimal 10 karakter.'
    if (!SUBTOPIC_LABELS.includes(form.sub_topic)) return 'Pilih subtopik yang sesuai kurikulum.'
    const opsi = {
      A: form.optionA.trim(),
      B: form.optionB.trim(),
      C: form.optionC.trim(),
      D: form.optionD.trim(),
    }
    for (const k of HURUF) {
      if (!opsi[k]) return `Pilihan ${k} wajib diisi.`
    }
    const unik = new Set(HURUF.map((k) => opsi[k].toLowerCase()))
    if (unik.size !== 4) return 'Keempat pilihan jawaban harus berbeda satu sama lain.'
    if (!HURUF.includes(form.correct_answer)) return 'Kunci jawaban harus salah satu dari A, B, C, atau D.'
    if (form.explanation.trim().length < 5) return 'Pembahasan wajib diisi agar siswa dapat belajar dari kesalahannya.'
    return ''
  }

  const simpanSoal = async (e) => {
    e.preventDefault()
    const galatValidasi = validasiForm()
    if (galatValidasi) {
      setFormError(galatValidasi)
      sound.error()
      return
    }
    setSaving(true)
    setFormError('')
    const payload = {
      category,
      sub_topic: form.sub_topic,
      question_text: form.question_text.trim(),
      options: {
        A: form.optionA.trim(),
        B: form.optionB.trim(),
        C: form.optionC.trim(),
        D: form.optionD.trim(),
      },
      correct_answer: form.correct_answer,
      explanation: form.explanation.trim(),
    }
    let err
    if (editing) {
      ({ error: err } = await supabase.from('questions').update(payload).eq('id', editing.id))
    } else {
      ({ error: err } = await supabase.from('questions').insert({ ...payload, created_by: teacherId }))
    }
    setSaving(false)
    if (err) {
      console.error('Gagal menyimpan soal:', err.message)
      setFormError(pesanGalatDb(err, 'Soal gagal disimpan. Periksa koneksi lalu coba lagi.'))
      sound.error()
      return
    }
    setFormOpen(false)
    setEditing(null)
    setMsg(editing ? 'Soal berhasil diperbarui.' : 'Soal berhasil ditambahkan.')
    sound.success()
    await muatData()
    onChanged?.()
  }

  const konfirmasiHapus = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setError('')
    setMsg('')
    const { error: err } = await supabase.from('questions').delete().eq('id', deleteTarget.id)
    setDeleting(false)
    if (err) {
      console.error('Gagal menghapus soal:', err.message)
      setError(pesanGalatDb(err, 'Soal gagal dihapus. Periksa koneksi lalu coba lagi.'))
      setDeleteTarget(null)
      sound.error()
      return
    }
    setItems((prev) => prev.filter((x) => x.id !== deleteTarget.id))
    setDeleteTarget(null)
    setMsg('Soal berhasil dihapus.')
    sound.back()
    onChanged?.()
  }

  const bukaImport = () => {
    sound.click()
    setImportOpen(true)
    setImportText('')
    setImportFileName('')
    setImportSubtopic(filterSubtopic !== 'semua' ? filterSubtopic : SUBTOPIC_LABELS[0])
    setImportError('')
    setImportErrors([])
    setMsg('')
  }

  const tutupImport = () => {
    if (importing) return
    setImportOpen(false)
    setImportFileName('')
    setImportError('')
    setImportErrors([])
  }

  const handlePilihFileJson = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const nama = file.name || ''
    const tipeValid = /\.json$/i.test(nama) || file.type === 'application/json' || file.type === 'text/json'
    if (!tipeValid) {
      setImportError('Pilih file berekstensi .json agar dapat dibaca sebagai daftar soal.')
      setImportErrors([])
      sound.error()
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setImportError('Ukuran file terlalu besar. Maksimal 2 MB per file JSON.')
      setImportErrors([])
      sound.error()
      return
    }

    try {
      const isi = (await file.text()).replace(/^\uFEFF/, '')
      setImportText(isi)
      setImportFileName(nama)
      setImportError('')
      setImportErrors([])
      sound.click()
    } catch (err) {
      console.error('Gagal membaca file JSON:', err)
      setImportError('File JSON gagal dibaca. Pastikan file tidak rusak lalu coba lagi.')
      setImportErrors([])
      sound.error()
    }
  }

  const pratinjauImport = useMemo(() => {
    if (!importOpen || !importText.trim()) return null
    return parseImporSoal(importText, { defaultSubtopic: importSubtopic })
  }, [importOpen, importText, importSubtopic])

  const imporSoal = async (e) => {
    e.preventDefault()
    setImportError('')
    setImportErrors([])
    setMsg('')
    const { items, errors } = parseImporSoal(importText, { defaultSubtopic: importSubtopic })
    if (errors.length > 0) {
      setImportErrors(errors)
      setImportError(`Masih ada ${errors.length} masalah yang perlu diperbaiki sebelum impor:`)
      sound.error()
      return
    }
    setImporting(true)
    const payload = items.map((q) => ({ ...q, category, created_by: teacherId }))
    const { error: err } = await supabase.from('questions').insert(payload)
    setImporting(false)
    if (err) {
      console.error('Gagal mengimpor soal:', err.message)
      setImportError(pesanGalatDb(err, 'Soal gagal diimpor. Periksa koneksi lalu coba lagi.'))
      sound.error()
      return
    }
    setImportOpen(false)
    setImportText('')
    setImportFileName('')
    setImportErrors([])
    setMsg(`${items.length} soal berhasil diimpor ke ${isCbt ? 'bank soal CBT' : 'Bank Soal'}.`)
    sound.success()
    await muatData()
    onChanged?.()
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <section className="card-surface" style={{ padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0 }}>
            <p className="label-pill" style={{ margin: '0 0 10px 0', fontSize: 12 }}>
              <ListChecks size={14} /> {isCbt ? 'Butir Soal Ujian CBT' : 'Butir Soal Latihan'}
            </p>
            <h2 style={{ margin: '0 0 6px 0', fontSize: 25, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', lineHeight: 1.25 }}>{title}</h2>
            <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.8, maxWidth: 680 }}>
              {description || 'Kelola soal pilihan ganda A-D lengkap dengan subtopik, kunci jawaban, dan pembahasan.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn-secondary" style={{ padding: '10px 15px', fontSize: 14, minHeight: 44 }} onClick={() => { sound.click(); muatData() }} disabled={loading}>
              <RefreshCw size={16} className={loading ? 'spin-slow' : undefined} /> Muat Ulang
            </button>
            <button type="button" className="btn-secondary" style={{ padding: '10px 15px', fontSize: 14, minHeight: 44 }} onClick={bukaImport} disabled={loading}>
              <Upload size={16} /> Impor Soal
            </button>
            <button type="button" className="btn-primary" style={{ padding: '10px 18px', fontSize: 15, minHeight: 44 }} onClick={bukaFormTambah}>
              <Plus size={18} /> Tambah Soal
            </button>
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
            <strong style={{ color: '#4A2C00', fontSize: 15 }}>
              Kelengkapan soal: {items.length} dari target {targetTotal}
            </strong>
            <span style={{
              padding: '5px 11px', borderRadius: 999, fontSize: 12, fontWeight: 800,
              background: totalKurang === 0 ? '#E2F8EC' : '#FFF3D6',
              color: totalKurang === 0 ? '#257A52' : '#946200',
              border: `2px solid ${totalKurang === 0 ? '#B8E8CC' : '#F3D48E'}`,
            }}>
              {totalKurang === 0
                ? (isCbt ? 'Siap dipilih untuk ujian CBT' : 'Bank Soal lengkap 40 butir')
                : `Masih kurang ${totalKurang} soal (${jumlahLengkap}/4 subtopik lengkap)`}
            </span>
          </div>

          <div className="mgmt-complete-grid">
            {SUBTOPICS.map((sub) => {
              const jumlah = perSubtopic[sub.label]?.length || 0
              const cukup = jumlah >= targetPerSubtopic
              const persen = Math.min(100, Math.round((jumlah / targetPerSubtopic) * 100))
              const aktif = filterSubtopic === sub.label
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => { sound.click(); setFilterSubtopic(aktif ? 'semua' : sub.label) }}
                  aria-pressed={aktif}
                  className="mgmt-complete-card"
                  style={{
                    borderColor: aktif ? sub.accent : '#F0E2CD',
                    background: aktif ? sub.soft : '#FFFBF0',
                    boxShadow: aktif ? `0 4px 0 ${sub.border}` : 'none',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                    <span style={{ fontSize: 13, fontWeight: 800, color: '#4A2C00', lineHeight: 1.4, textAlign: 'left' }}>{sub.shortLabel}</span>
                    {cukup ? <CheckCircle2 size={18} style={{ color: '#257A52', flexShrink: 0 }} /> : <span style={{ fontSize: 12, fontWeight: 800, color: '#946200', whiteSpace: 'nowrap' }}>{jumlah}/{targetPerSubtopic}</span>}
                  </div>
                  <div style={{ height: 9, borderRadius: 999, background: '#F0E2CD', overflow: 'hidden', marginTop: 8 }}>
                    <div style={{ width: `${persen}%`, height: '100%', borderRadius: 999, background: cukup ? '#4CC38A' : sub.accent, transition: 'width .3s ease' }} />
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: cukup ? '#257A52' : '#8A6A3E', marginTop: 5, textAlign: 'left' }}>
                    {cukup ? `Lengkap (${jumlah} soal)` : `Kurang ${targetPerSubtopic - jumlah} soal lagi`}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {error && (
          <div className="notice-error" style={{ marginTop: 14, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span style={{ flex: 1 }}>{error}</span>
          </div>
        )}
        {msg && (
          <div className="notice-success" style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={18} style={{ flexShrink: 0 }} /> {msg}
          </div>
        )}
      </section>

      <section className="card-surface" style={{ padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: '0 0 2px 0', fontSize: 20, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>
              Daftar Soal {filterSubtopic !== 'semua' ? `- ${getSubtopic(filterSubtopic).shortLabel}` : ''}
            </h3>
            <p style={{ margin: 0, color: '#7A5A30', fontSize: 13 }}>
              Menampilkan {daftarTampil.length} dari {items.length} soal.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', flex: 1, justifyContent: 'flex-end' }}>
            <div style={{ position: 'relative', minWidth: 220, flex: '0 1 280px' }}>
              <Search size={17} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: '#A58A68', pointerEvents: 'none' }} />
              <input
                className="input-field"
                style={{ paddingLeft: 40, minHeight: 44, fontSize: 14 }}
                placeholder="Cari teks soal atau pilihan..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Cari soal"
              />
            </div>
            {filterSubtopic !== 'semua' && (
              <button type="button" className="btn-secondary" style={{ padding: '8px 13px', fontSize: 13, minHeight: 44 }} onClick={() => { sound.back(); setFilterSubtopic('semua') }}>
                Tampilkan Semua
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '18px 0', display: 'flex', alignItems: 'center', gap: 10, color: '#7A5A30', fontWeight: 600 }}>
            <RefreshCw size={18} className="spin-slow" /> Memuat daftar soal...
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: '24px 18px', borderRadius: 16, background: '#FFFBF0', border: '2px dashed #E4D5C0', color: '#7A5A30', textAlign: 'center', display: 'grid', justifyItems: 'center', gap: 8 }}>
            <Info size={24} />
            <div>
              <strong style={{ display: 'block', color: '#4A2C00', marginBottom: 2 }}>
                {isCbt ? 'Belum ada soal CBT' : 'Belum ada soal Bank Soal'}
              </strong>
              <span>
                {isCbt
                  ? 'Tambahkan 40 soal CBT (10 per subtopik) agar ujian dapat dipublikasikan, atau jalankan migrasi seed soal di Supabase.'
                  : 'Tambahkan soal latihan untuk empat subtopik, atau jalankan migrasi seed soal di Supabase.'}
              </span>
            </div>
            <button type="button" className="btn-primary" style={{ padding: '10px 18px', fontSize: 15, minHeight: 44 }} onClick={bukaFormTambah}>
              <Plus size={17} /> Tambah Soal Pertama
            </button>
          </div>
        ) : daftarTampil.length === 0 ? (
          <div style={{ padding: '18px 16px', borderRadius: 16, background: '#FFFBF0', border: '2px dashed #E4D5C0', color: '#7A5A30', textAlign: 'center' }}>
            Tidak ada soal yang cocok dengan filter atau kata pencarianmu.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {daftarTampil.map((q, idx) => {
              const meta = getSubtopic(q.sub_topic)
              return (
                <article key={q.id} style={{ border: '2px solid #F0E2CD', borderRadius: 18, padding: 16, background: '#FFFBF0', borderLeft: `5px solid ${meta.accent}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
                        <span style={{ padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 800, background: meta.soft, color: meta.deep, border: `2px solid ${meta.border}` }}>
                          {q.sub_topic || 'Tanpa subtopik'}
                        </span>
                      </div>
                      <p style={{ margin: 0, color: '#4A2C00', lineHeight: 1.75, fontWeight: 600 }}>
                        <span style={{ color: '#8A6A3E', marginRight: 6 }}>{idx + 1}.</span>
                        {q.question_text}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                      <button type="button" className="btn-secondary" style={{ padding: '8px 10px', minHeight: 40 }} onClick={() => bukaFormEdit(q)} aria-label={`Edit soal nomor ${idx + 1}`} title="Edit soal">
                        <Pencil size={16} />
                      </button>
                      <button type="button" className="btn-secondary" style={{ padding: '8px 10px', minHeight: 40, color: '#A63A3A' }} onClick={() => { sound.click(); setDeleteTarget(q) }} aria-label={`Hapus soal nomor ${idx + 1}`} title="Hapus soal">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, marginTop: 12 }}>
                    {HURUF.map((k) => {
                      const kunci = q.correct_answer === k
                      return (
                        <div key={k} style={{
                          display: 'flex', gap: 8, alignItems: 'flex-start', padding: '8px 11px', borderRadius: 12,
                          background: kunci ? '#E8F8F0' : '#FFFFFF', border: `2px solid ${kunci ? '#8ED9B0' : '#F0E2CD'}`,
                          fontSize: 14, color: kunci ? '#1F5E3E' : '#5B4326', lineHeight: 1.6,
                        }}>
                          <strong style={{ flexShrink: 0 }}>{k}.</strong>
                          <span style={{ flex: 1 }}>{q.options?.[k] || '-'}</span>
                          {kunci && <span style={{ fontSize: 11, fontWeight: 800, color: '#257A52', whiteSpace: 'nowrap' }}>Kunci</span>}
                        </div>
                      )
                    })}
                  </div>

                  {q.explanation && (
                    <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 12, background: '#FFF8ED', border: '2px solid #F0E2CD', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                      <MessageSquareText size={16} style={{ color: '#8A6A3E', flexShrink: 0, marginTop: 3 }} />
                      <p style={{ margin: 0, fontSize: 13.5, color: '#5B4326', lineHeight: 1.7 }}>
                        <strong>Pembahasan:</strong> {q.explanation}
                      </p>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>

      <Modal
        open={formOpen}
        onClose={tutupForm}
        title={editing ? 'Edit Soal' : 'Tambah Soal Baru'}
        subtitle={isCbt ? 'Manajemen Soal CBT' : 'Manajemen Bank Soal'}
        maxWidth={780}
      >
        <form onSubmit={simpanSoal} style={{ display: 'grid', gap: 12 }}>
          {formError && (
            <div className="notice-error" style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label htmlFor="mgmtSubtopic" style={{ display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }}>
              Subtopik kurikulum
            </label>
            <select id="mgmtSubtopic" className="input-field" value={form.sub_topic} onChange={(e) => setForm({ ...form, sub_topic: e.target.value })}>
              {SUBTOPICS.map((s) => <option key={s.id} value={s.label}>{s.label}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="mgmtQuestionText" style={{ display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }}>
              Teks soal
            </label>
            <textarea
              id="mgmtQuestionText"
              className="input-field"
              rows={3}
              value={form.question_text}
              onChange={(e) => setForm({ ...form, question_text: e.target.value })}
              placeholder="Tulis pertanyaan yang jelas sesuai bahasa siswa kelas V SD..."
              style={{ resize: 'vertical' }}
            />
          </div>

          <div className="mgmt-options-grid">
            {HURUF.map((k) => (
              <div key={k}>
                <label htmlFor={`mgmtOption${k}`} style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }}>
                  Pilihan {k}
                  {form.correct_answer === k && (
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#257A52', background: '#E2F8EC', border: '1px solid #B8E8CC', borderRadius: 999, padding: '1px 8px' }}>Kunci</span>
                  )}
                </label>
                <input
                  id={`mgmtOption${k}`}
                  className="input-field"
                  value={form[`option${k}`]}
                  onChange={(e) => setForm({ ...form, [`option${k}`]: e.target.value })}
                  placeholder={`Teks pilihan ${k}`}
                />
              </div>
            ))}
          </div>

          <div className="mgmt-key-explanation">
            <div>
              <label htmlFor="mgmtCorrectAnswer" style={{ display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }}>
                Kunci jawaban
              </label>
              <select id="mgmtCorrectAnswer" className="input-field" value={form.correct_answer} onChange={(e) => setForm({ ...form, correct_answer: e.target.value })}>
                {HURUF.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="mgmtExplanation" style={{ display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }}>
                Pembahasan
              </label>
              <textarea
                id="mgmtExplanation"
                className="input-field"
                rows={2}
                value={form.explanation}
                onChange={(e) => setForm({ ...form, explanation: e.target.value })}
                placeholder="Jelaskan alasan jawaban benar dengan bahasa yang mudah dipahami siswa."
                style={{ resize: 'vertical' }}
              />
            </div>
          </div>

          <p style={{ margin: 0, fontSize: 13, color: '#8A6A3E', lineHeight: 1.7 }}>
            {isCbt
              ? 'Soal CBT hanya dapat dibaca siswa melalui lembar ujian resmi dan tidak pernah dikirim lengkap dengan kunci jawabannya saat ujian berlangsung.'
              : 'Soal Bank Soal dapat dikerjakan siswa secara mandiri tanpa batas waktu, lengkap dengan pembahasan setelah selesai.'}
          </p>

          <div className="app-modal-footer" style={{ marginTop: 6 }}>
            <button type="button" className="btn-secondary" onClick={tutupForm} disabled={saving}>Batal</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? <RefreshCw size={17} className="spin-slow" /> : <Save size={17} />}
              {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Soal'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => { if (!deleting) setDeleteTarget(null) }}
        title="Hapus soal ini?"
        subtitle="Konfirmasi"
        maxWidth={460}
        footer={(
          <>
            <button type="button" className="btn-secondary" onClick={() => { sound.back(); setDeleteTarget(null) }} disabled={deleting}>Batal</button>
            <button type="button" className="btn-primary" style={{ background: '#FF6B5E', boxShadow: '0 5px 0 #D94C41' }} onClick={konfirmasiHapus} disabled={deleting}>
              {deleting ? <RefreshCw size={17} className="spin-slow" /> : <Trash2 size={17} />}
              {deleting ? 'Menghapus...' : 'Ya, Hapus Soal'}
            </button>
          </>
        )}
      >
        <p style={{ margin: 0, color: '#5B4326', lineHeight: 1.8 }}>
          Soal berikut akan dihapus permanen dari {isCbt ? 'bank soal CBT' : 'Bank Soal'}:
        </p>
        <p style={{ margin: '10px 0 0 0', padding: '12px 14px', borderRadius: 14, background: '#FFFBF0', border: '2px solid #F0E2CD', color: '#4A2C00', fontWeight: 600, lineHeight: 1.7 }}>
          {deleteTarget?.question_text}
        </p>
        <p style={{ margin: '10px 0 0 0', fontSize: 13, color: '#8A6A3E', lineHeight: 1.7 }}>
          Tindakan ini tidak dapat dibatalkan. Soal yang sudah terpasang pada ujian CBT harus dikeluarkan dari ujian terlebih dahulu.
        </p>
      </Modal>

      <Modal
        open={importOpen}
        onClose={tutupImport}
        title="Impor Soal (JSON)"
        subtitle={isCbt ? 'Manajemen Soal CBT' : 'Manajemen Bank Soal'}
        maxWidth={780}
      >
        <form onSubmit={imporSoal} style={{ display: 'grid', gap: 12 }}>
          {(importErrors.length > 0 || pratinjauImport?.errors?.length > 0) && (
            <div className="notice-error" style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ display: 'block', marginBottom: 4 }}>
                  {importErrors.length > 0 ? importError : 'Periksa kembali JSON berikut sebelum mengimpor:'}
                </strong>
                <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7, fontSize: 13 }}>
                  {(importErrors.length > 0 ? importErrors : pratinjauImport.errors).slice(0, 12).map((pesan, i) => (
                    <li key={i}>{pesan}</li>
                  ))}
                </ul>
                {((importErrors.length > 0 ? importErrors : pratinjauImport.errors).length > 12) && (
                  <span style={{ display: 'block', marginTop: 4, fontSize: 12.5 }}>
                    dan {((importErrors.length > 0 ? importErrors : pratinjauImport.errors).length - 12)} masalah lainnya.
                  </span>
                )}
              </div>
            </div>
          )}
          {importError && importErrors.length === 0 && (
            <div className="notice-error" style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{importError}</span>
            </div>
          )}

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
              <label htmlFor="mgmtImportJson" style={{ fontWeight: 700, color: '#5B4326', fontSize: 14 }}>
                Pilih file .json atau tempel array JSON soal di bawah ini
              </label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handlePilihFileJson}
                  style={{ display: 'none' }}
                  aria-label="Unggah file JSON soal"
                />
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '6px 11px', fontSize: 12.5, minHeight: 36 }}
                  onClick={() => { sound.click(); fileInputRef.current?.click() }}
                  disabled={importing}
                >
                  <FileJson size={14} /> Pilih File JSON
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '6px 11px', fontSize: 12.5, minHeight: 36 }}
                  onClick={() => { sound.click(); setImportText(CONTOH_IMPOR_JSON); setImportFileName(''); setImportError(''); setImportErrors([]) }}
                  disabled={importing}
                >
                  <ClipboardPaste size={14} /> Gunakan Contoh
                </button>
              </div>
            </div>
            {importFileName && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, padding: '6px 10px', borderRadius: 10, background: '#FFF3D6', border: '1.5px solid #F3D48E', fontSize: 12.5, color: '#5B4326' }}>
                <FileJson size={14} style={{ flexShrink: 0, color: '#946200' }} />
                <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  File dimuat: <strong>{importFileName}</strong>
                </span>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ padding: '2px 6px', fontSize: 12, color: '#946200', minHeight: 'auto' }}
                  onClick={() => { setImportFileName(''); setImportText(''); setImportError(''); setImportErrors([]) }}
                >
                  Hapus
                </button>
              </div>
            )}
            <textarea
              id="mgmtImportJson"
              className="input-field"
              rows={11}
              value={importText}
              onChange={(e) => { setImportText(e.target.value); setImportFileName(''); setImportError(''); setImportErrors([]) }}
              placeholder={CONTOH_IMPOR_JSON}
              spellCheck={false}
              style={{ resize: 'vertical', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', fontSize: 13, lineHeight: 1.6 }}
            />
          </div>

          <div>
            <label htmlFor="mgmtImportSubtopic" style={{ display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }}>
              Subtopik untuk soal yang tidak mencantumkan <code>sub_topic</code>
            </label>
            <select
              id="mgmtImportSubtopic"
              className="input-field"
              value={importSubtopic}
              onChange={(e) => { setImportSubtopic(e.target.value); setImportError(''); setImportErrors([]) }}
            >
              {SUBTOPICS.map((s) => <option key={s.id} value={s.label}>{s.label}</option>)}
            </select>
          </div>

          {pratinjauImport && pratinjauImport.errors.length === 0 && (
            <div className="notice-success" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={17} style={{ flexShrink: 0 }} />
              Terbaca {pratinjauImport.items.length} soal yang siap diimpor ke {isCbt ? 'bank soal CBT' : 'Bank Soal'}.
            </div>
          )}

          <p style={{ margin: 0, fontSize: 13, color: '#8A6A3E', lineHeight: 1.75 }}>
            Setiap objek wajib memiliki <code>text</code> (minimal 10 karakter), <code>options</code> berisi pilihan A sampai D, dan <code>correctAnswer</code> berisi A sampai D.
            Opsional: <code>sub_topic</code> (salah satu dari empat subtopik kurikulum), <code>explanation</code>, dan <code>type: "multiple_choice"</code>.
            Field seperti <code>weight</code> atau <code>difficulty</code> boleh ada, tetapi belum disimpan oleh aplikasi.
          </p>

          <div className="app-modal-footer" style={{ marginTop: 6 }}>
            <button type="button" className="btn-secondary" onClick={tutupImport} disabled={importing}>Batal</button>
            <button type="submit" className="btn-primary" disabled={importing}>
              {importing ? <RefreshCw size={17} className="spin-slow" /> : <Upload size={17} />}
              {importing ? 'Mengimpor...' : 'Impor Sekarang'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
