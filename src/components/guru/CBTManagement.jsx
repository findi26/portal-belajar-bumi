import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Plus, Pencil, Trash2, RefreshCw, ClipboardList, CalendarDays, Timer,
  Target, Repeat, Shuffle, Eye, Send, Lock, XCircle, AlertTriangle,
  CheckCircle2, Info, Users, Save, ListChecks, Trophy, ArrowRight, BookOpen,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { sound } from '../../lib/sound'
import {
  SUBTOPICS, SUBTOPIC_LABELS, CBT_TARGET_TOTAL, CBT_TARGET_PER_SUBTOPIC, getSubtopic,
} from '../../lib/curriculum'
import {
  formatTanggal, keDateTimeLocal, dariDateTimeLocal, phaseOf, statusLabel,
  pesanErrorCbt, ASSESSMENT_STATUS,
} from '../../lib/cbt'
import Modal from '../Modal'

const HURUF = ['A', 'B', 'C', 'D']

function formAwal(classes) {
  const mulai = new Date(Date.now() + 60 * 60 * 1000)
  const selesai = new Date(Date.now() + 3 * 60 * 60 * 1000)
  return {
    title: '',
    description: '',
    class_id: classes[0]?.id || '',
    start_at: keDateTimeLocal(mulai),
    end_at: keDateTimeLocal(selesai),
    duration_minutes: 60,
    max_attempts: 1,
    kkm: 75,
    shuffle_questions: true,
    shuffle_options: true,
    show_explanation: false,
  }
}

function formDariAssessment(a) {
  return {
    title: a.title || '',
    description: a.description || '',
    class_id: a.class_id || '',
    start_at: keDateTimeLocal(a.start_at),
    end_at: keDateTimeLocal(a.end_at),
    duration_minutes: a.duration_minutes ?? 60,
    max_attempts: a.max_attempts ?? 1,
    kkm: a.kkm ?? 75,
    shuffle_questions: Boolean(a.shuffle_questions),
    shuffle_options: Boolean(a.shuffle_options),
    show_explanation: Boolean(a.show_explanation),
  }
}

function badgeStatus(assessment) {
  if (assessment.status === 'draft') {
    return { label: 'Draft', ...ASSESSMENT_STATUS.draft, phase: 'draft' }
  }
  if (assessment.status === 'closed') {
    return { label: 'Ditutup', ...ASSESSMENT_STATUS.closed, phase: 'closed' }
  }
  const fase = phaseOf(assessment)
  if (fase === 'upcoming') return { label: 'Dipublikasikan - Belum Dimulai', bg: '#E9F5FF', color: '#1F6FA3', border: '#B9DFF7', phase: fase }
  if (fase === 'ended') return { label: 'Dipublikasikan - Waktu Berakhir', bg: '#FFE3E0', color: '#A63A3A', border: '#FFB8B0', phase: fase }
  return { label: 'Dipublikasikan - Sedang Berlangsung', bg: '#E2F8EC', color: '#257A52', border: '#B8E8CC', phase: fase }
}

export default function CBTManagement({ teacherId, onOpenResults, onGoToClass }) {
  const [classes, setClasses] = useState([])
  const [assessments, setAssessments] = useState([])
  const [cbtQuestions, setCbtQuestions] = useState([])
  const [attachments, setAttachments] = useState([])
  const [attemptCounts, setAttemptCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(() => formAwal([]))
  const [selectedIds, setSelectedIds] = useState([])
  const [pickerSubtopic, setPickerSubtopic] = useState(SUBTOPIC_LABELS[0])
  const [pickerMsg, setPickerMsg] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [validationModal, setValidationModal] = useState(null)
  const [previewTarget, setPreviewTarget] = useState(null)
  const [confirmAction, setConfirmAction] = useState(null)
  const [processingId, setProcessingId] = useState(null)

  const muatData = useCallback(async () => {
    if (!teacherId) return
    setLoading(true)
    setError('')
    const [cRes, aRes, qRes] = await Promise.all([
      supabase.from('classes').select('id, class_name, class_code').eq('teacher_id', teacherId).order('class_name'),
      supabase.from('cbt_assessments').select('*').eq('teacher_id', teacherId).order('created_at', { ascending: false }),
      supabase.from('questions').select('id, sub_topic, question_text, options, correct_answer, explanation, created_at').eq('category', 'cbt').order('created_at', { ascending: true }),
    ])
    setClasses(cRes.data || [])
    if (aRes.error || qRes.error) {
      const err = aRes.error || qRes.error
      setError(pesanErrorCbt(err, 'Gagal memuat data ujian CBT. Periksa koneksi lalu coba lagi.'))
      console.error('Gagal memuat CBT guru:', err.message)
      setAssessments([])
      setCbtQuestions([])
      setAttachments([])
      setAttemptCounts({})
      setLoading(false)
      return
    }
    const daftar = aRes.data || []
    setAssessments(daftar)
    setCbtQuestions(qRes.data || [])

    const ids = daftar.map((a) => a.id)
    if (ids.length > 0) {
      const [attRes, trRes] = await Promise.all([
        supabase.from('cbt_assessment_questions').select('assessment_id, question_id, position').in('assessment_id', ids),
        supabase.from('cbt_attempts').select('id, assessment_id, status').in('assessment_id', ids),
      ])
      if (attRes.error) console.error('Gagal memuat soal ujian:', attRes.error.message)
      setAttachments(attRes.data || [])
      if (trRes.error) console.error('Gagal memuat percobaan ujian:', trRes.error.message)
      const counts = {}
      for (const t of trRes.data || []) counts[t.assessment_id] = (counts[t.assessment_id] || 0) + 1
      setAttemptCounts(counts)
    } else {
      setAttachments([])
      setAttemptCounts({})
    }
    setLoading(false)
  }, [teacherId])

  useEffect(() => { muatData() }, [muatData])

  const questionMap = useMemo(() => {
    const map = new Map()
    for (const q of cbtQuestions) map.set(q.id, q)
    return map
  }, [cbtQuestions])

  const kelasMap = useMemo(() => {
    const map = new Map()
    for (const c of classes) map.set(c.id, c)
    return map
  }, [classes])

  const petaTerpasang = useMemo(() => {
    const peta = new Map()
    for (const a of attachments) {
      if (!peta.has(a.assessment_id)) peta.set(a.assessment_id, [])
      peta.get(a.assessment_id).push(a.question_id)
    }
    return peta
  }, [attachments])

  const soalPerSubtopicTersedia = useMemo(() => {
    const peta = Object.fromEntries(SUBTOPIC_LABELS.map((l) => [l, 0]))
    for (const q of cbtQuestions) if (peta[q.sub_topic] != null) peta[q.sub_topic] += 1
    return peta
  }, [cbtQuestions])

  const selectedMap = useMemo(() => {
    const peta = Object.fromEntries(SUBTOPIC_LABELS.map((l) => [l, 0]))
    for (const id of selectedIds) {
      const q = questionMap.get(id)
      if (q && peta[q.sub_topic] != null) peta[q.sub_topic] += 1
    }
    return peta
  }, [selectedIds, questionMap])

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])

  const bukaTambah = () => {
    setError('')
    setMsg('')
    if (classes.length === 0) {
      setError('Buat kelas terlebih dahulu di tab Kelas sebelum menyusun ujian CBT.')
      sound.error()
      return
    }
    if (cbtQuestions.length === 0) {
      setError('Belum ada soal kategori CBT. Tambahkan soal di tab Manajemen Soal CBT terlebih dahulu.')
      sound.error()
      return
    }
    sound.click()
    setEditing(null)
    setForm(formAwal(classes))
    setSelectedIds([])
    setPickerSubtopic(SUBTOPIC_LABELS[0])
    setPickerMsg('')
    setFormError('')
    setEditorOpen(true)
  }

  const bukaEdit = (assessment) => {
    if (assessment.status !== 'draft') return
    sound.click()
    setError('')
    setMsg('')
    setEditing(assessment)
    setForm(formDariAssessment(assessment))
    const terpasang = (petaTerpasang.get(assessment.id) || []).filter((id) => questionMap.has(id))
    setSelectedIds(terpasang)
    const kurang = SUBTOPICS.find((s) => terpasang.filter((id) => questionMap.get(id)?.sub_topic === s.label).length < CBT_TARGET_PER_SUBTOPIC)
    setPickerSubtopic(kurang?.label || SUBTOPIC_LABELS[0])
    setPickerMsg('')
    setFormError('')
    setEditorOpen(true)
  }

  const tutupEditor = () => {
    if (saving) return
    setEditorOpen(false)
    setEditing(null)
    setFormError('')
    setPickerMsg('')
  }

  const toggleSoal = (q) => {
    setPickerMsg('')
    if (selectedSet.has(q.id)) {
      sound.back()
      setSelectedIds(selectedIds.filter((id) => id !== q.id))
      return
    }
    const jumlahSub = selectedMap[q.sub_topic] || 0
    if (jumlahSub >= CBT_TARGET_PER_SUBTOPIC) {
      setPickerMsg(`Subtopik "${q.sub_topic}" sudah berisi ${CBT_TARGET_PER_SUBTOPIC} soal. Lepaskan salah satu soal terlebih dahulu bila ingin menggantinya.`)
      sound.error()
      return
    }
    if (selectedIds.length >= CBT_TARGET_TOTAL) {
      setPickerMsg(`Ujian CBT berisi tepat ${CBT_TARGET_TOTAL} soal. Lepaskan salah satu soal terlebih dahulu bila ingin menggantinya.`)
      sound.error()
      return
    }
    sound.click()
    setSelectedIds([...selectedIds, q.id])
  }

  const pilihOtomatis = () => {
    const ids = []
    for (const sub of SUBTOPICS) {
      const daftar = cbtQuestions.filter((q) => q.sub_topic === sub.label).slice(0, CBT_TARGET_PER_SUBTOPIC)
      ids.push(...daftar.map((q) => q.id))
    }
    setSelectedIds(ids)
    if (ids.length === CBT_TARGET_TOTAL) {
      setPickerMsg('')
      setMsg('40 soal CBT berhasil dipilih otomatis (10 per subtopik).')
    } else {
      setPickerMsg(`Baru tersedia ${ids.length} soal CBT dari target ${CBT_TARGET_TOTAL}. Lengkapi soal di tab Manajemen Soal CBT sebelum publikasi.`)
    }
    sound.success()
  }

  const kosongkanPilihan = () => {
    sound.back()
    setSelectedIds([])
    setPickerMsg('')
  }

  const validasiForm = () => {
    if (form.title.trim().length < 3) return 'Judul ujian minimal 3 karakter.'
    if (!form.class_id || !kelasMap.has(form.class_id)) return 'Pilih kelas yang kamu kelola.'
    const mulai = dariDateTimeLocal(form.start_at)
    const selesai = dariDateTimeLocal(form.end_at)
    if (!mulai || !selesai) return 'Waktu mulai dan waktu selesai wajib diisi.'
    if (new Date(selesai) <= new Date(mulai)) return 'Waktu selesai harus setelah waktu mulai.'
    const durasi = Number(form.duration_minutes)
    if (!Number.isInteger(durasi) || durasi < 5 || durasi > 300) return 'Durasi ujian harus bilangan bulat 5 sampai 300 menit.'
    const percobaan = Number(form.max_attempts)
    if (!Number.isInteger(percobaan) || percobaan < 1 || percobaan > 10) return 'Maksimal percobaan harus 1 sampai 10 kali.'
    const kkm = Number(form.kkm)
    if (!Number.isInteger(kkm) || kkm < 0 || kkm > 100) return 'KKM harus bilangan bulat 0 sampai 100.'
    return ''
  }

  const simpanUjian = async (e) => {
    e.preventDefault()
    const galat = validasiForm()
    if (galat) {
      setFormError(galat)
      sound.error()
      return
    }
    setSaving(true)
    setFormError('')
    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      class_id: form.class_id,
      start_at: dariDateTimeLocal(form.start_at),
      end_at: dariDateTimeLocal(form.end_at),
      duration_minutes: Number(form.duration_minutes),
      max_attempts: Number(form.max_attempts),
      kkm: Number(form.kkm),
      shuffle_questions: Boolean(form.shuffle_questions),
      shuffle_options: Boolean(form.shuffle_options),
      show_explanation: Boolean(form.show_explanation),
    }

    let savedId = editing?.id || null
    if (editing) {
      const { data, error: err } = await supabase
        .from('cbt_assessments')
        .update(payload)
        .eq('id', editing.id)
        .eq('teacher_id', teacherId)
        .select('id')
        .single()
      if (err || !data) {
        setSaving(false)
        console.error('Gagal memperbarui ujian:', err?.message)
        setFormError(pesanErrorCbt(err, 'Pengaturan ujian gagal disimpan. Periksa koneksi lalu coba lagi.'))
        sound.error()
        return
      }
      savedId = data.id
    } else {
      const { data, error: err } = await supabase
        .from('cbt_assessments')
        .insert({ ...payload, teacher_id: teacherId, status: 'draft' })
        .select('id')
        .single()
      if (err || !data) {
        setSaving(false)
        console.error('Gagal membuat ujian:', err?.message)
        setFormError(pesanErrorCbt(err, 'Ujian gagal dibuat. Periksa koneksi lalu coba lagi.'))
        sound.error()
        return
      }
      savedId = data.id
    }

    const { error: delErr } = await supabase
      .from('cbt_assessment_questions')
      .delete()
      .eq('assessment_id', savedId)
    if (delErr) {
      setSaving(false)
      console.error('Gagal memperbarui pilihan soal:', delErr.message)
      setFormError('Daftar soal ujian gagal diperbarui. Pastikan ujian masih berstatus Draft lalu coba lagi.')
      sound.error()
      return
    }
    if (selectedIds.length > 0) {
      const baris = selectedIds.map((qid, idx) => ({ assessment_id: savedId, question_id: qid, position: idx }))
      const { error: insErr } = await supabase.from('cbt_assessment_questions').insert(baris)
      if (insErr) {
        setSaving(false)
        console.error('Gagal menyimpan pilihan soal:', insErr.message)
        setFormError(pesanErrorCbt(insErr, 'Ujian tersimpan, tetapi pilihan soal gagal disimpan. Buka kembali ujian untuk mencoba lagi.'))
        sound.error()
        await muatData()
        return
      }
    }

    setSaving(false)
    setEditorOpen(false)
    setEditing(null)
    setMsg(editing
      ? 'Perubahan ujian berhasil disimpan.'
      : 'Ujian baru berhasil dibuat sebagai Draft. Periksa kembali lalu publikasikan bila sudah siap.')
    sound.success()
    await muatData()
  }

  const cekPublikasi = async (assessment) => {
    setProcessingId(assessment.id)
    setError('')
    setMsg('')
    const { data, error: err } = await supabase.rpc('cbt_validate_assessment', { p_assessment_id: assessment.id })
    setProcessingId(null)
    if (err) {
      setError(pesanErrorCbt(err, 'Gagal memeriksa kesiapan ujian.'))
      sound.error()
      return
    }
    if (!data?.valid) {
      setValidationModal({ assessment, errors: data?.errors || ['Ujian belum memenuhi syarat publikasi.'] })
      sound.error()
      return
    }
    setConfirmAction({ type: 'publish', assessment })
  }

  const jalankanAksi = async () => {
    if (!confirmAction) return
    const { type, assessment } = confirmAction
    const rpc = type === 'publish' ? 'cbt_publish_assessment' : type === 'close' ? 'cbt_close_assessment' : 'cbt_delete_assessment'
    setProcessingId(assessment.id)
    setError('')
    setMsg('')
    const { data, error: err } = await supabase.rpc(rpc, { p_assessment_id: assessment.id })
    setProcessingId(null)
    setConfirmAction(null)
    if (err) {
      setError(pesanErrorCbt(err, 'Aksi gagal dijalankan. Periksa koneksi lalu coba lagi.'))
      sound.error()
      return
    }
    if (!data?.ok) {
      if (data?.errors?.length) setValidationModal({ assessment, errors: data.errors })
      else setError(data?.error || 'Aksi gagal dijalankan.')
      sound.error()
      return
    }
    setMsg(data.message || 'Aksi berhasil dijalankan.')
    sound.success()
    await muatData()
  }

  const bukaPratinjau = (assessment) => {
    sound.click()
    const ids = (petaTerpasang.get(assessment.id) || []).filter((id) => questionMap.has(id))
    const soal = ids.map((id) => questionMap.get(id)).filter(Boolean)
    setPreviewTarget({ assessment, soal })
  }

  const pickerQuestions = useMemo(
    () => cbtQuestions.filter((q) => q.sub_topic === pickerSubtopic),
    [cbtQuestions, pickerSubtopic]
  )

  const totalSoalTersedia = cbtQuestions.length
  const siapTotal = selectedIds.length === CBT_TARGET_TOTAL

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <section className="card-surface" style={{ padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0 }}>
            <p className="label-pill" style={{ margin: '0 0 10px 0', fontSize: 12 }}>
              <ClipboardList size={14} /> Manajemen Ujian CBT
            </p>
            <h2 style={{ margin: '0 0 6px 0', fontSize: 25, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', lineHeight: 1.25 }}>Ujian Computer Based Test</h2>
            <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.8, maxWidth: 720 }}>
              Susun ujian untuk kelasmu, pilih tepat 40 soal CBT (10 per subtopik), lalu publikasikan. Ujian yang sudah dipublikasikan akan terkunci agar penilaian tetap adil.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn-secondary" style={{ padding: '10px 15px', fontSize: 14, minHeight: 44 }} onClick={() => { sound.click(); muatData() }} disabled={loading}>
              <RefreshCw size={16} className={loading ? 'spin-slow' : undefined} /> Muat Ulang
            </button>
            <button type="button" className="btn-primary" style={{ padding: '10px 18px', fontSize: 15, minHeight: 44 }} onClick={bukaTambah} disabled={loading}>
              <Plus size={18} /> Buat Ujian Baru
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
          <span className="chip" style={{ fontSize: 13 }}><BookOpen size={15} /> {totalSoalTersedia} soal CBT tersedia</span>
          <span className="chip" style={{ fontSize: 13 }}><Users size={15} /> {classes.length} kelas</span>
          <span className="chip" style={{ fontSize: 13 }}><ClipboardList size={15} /> {assessments.length} ujian</span>
        </div>

        {classes.length === 0 && (
          <div className="notice-warning" style={{ marginTop: 14, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <AlertTriangle size={18} style={{ flexShrink: 0 }} />
            <span style={{ flex: 1, minWidth: 220 }}>Kamu belum memiliki kelas. Buat kelas terlebih dahulu agar dapat menyusun ujian CBT.</span>
            {onGoToClass && (
              <button type="button" className="btn-secondary" style={{ padding: '8px 14px', fontSize: 13, minHeight: 40 }} onClick={() => { sound.click(); onGoToClass() }}>
                Ke Tab Kelas <ArrowRight size={15} />
              </button>
            )}
          </div>
        )}
        {totalSoalTersedia === 0 && (
          <div className="notice-warning" style={{ marginTop: 14, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>Belum ada soal kategori CBT di database. Tambahkan soal di tab Manajemen Soal CBT, atau minta admin menjalankan migrasi seed soal di Supabase.</span>
          </div>
        )}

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

      {loading ? (
        <div className="card-surface" style={{ padding: 28, display: 'flex', alignItems: 'center', gap: 12, color: '#7A5A30', fontWeight: 600 }}>
          <RefreshCw size={20} className="spin-slow" /> Memuat ujian CBT...
        </div>
      ) : assessments.length === 0 ? (
        <div className="card-cream" style={{ padding: 24, display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <span style={{ width: 46, height: 46, borderRadius: 14, background: '#F5EDFF', color: '#6B34B8', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <ClipboardList size={23} />
          </span>
          <div>
            <h3 style={{ margin: '0 0 6px 0', fontSize: 20, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>Belum ada ujian CBT</h3>
            <p style={{ margin: 0, color: '#7A5A30', lineHeight: 1.8 }}>
              Tekan tombol Buat Ujian Baru untuk menyusun ujian akhir bagi kelasmu. Ujian berstatus Draft dapat diubah kapan saja sebelum dipublikasikan.
            </p>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {assessments.map((assessment) => {
            const badge = badgeStatus(assessment)
            const terpasang = petaTerpasang.get(assessment.id) || []
            const jumlahSoal = terpasang.filter((id) => questionMap.has(id)).length
            const jumlahPercobaan = attemptCounts[assessment.id] || 0
            const kelas = kelasMap.get(assessment.class_id)
            const proses = processingId === assessment.id
            const draft = assessment.status === 'draft'
            const published = assessment.status === 'published'
            const bisaHapus = jumlahPercobaan === 0
            return (
              <article key={assessment.id} className="card-surface animate-in" style={{ padding: 20, borderLeft: `6px solid ${badge.color}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
                      <span style={{ padding: '5px 11px', borderRadius: 999, fontSize: 12, fontWeight: 800, background: badge.bg, color: badge.color, border: `2px solid ${badge.border}` }}>
                        {badge.label}
                      </span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#8A6A3E' }}>Dibuat {formatTanggal(assessment.created_at, false)}</span>
                    </div>
                    <h3 style={{ margin: '0 0 6px 0', fontSize: 21, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', lineHeight: 1.3 }}>{assessment.title}</h3>
                    {assessment.description && (
                      <p style={{ margin: '0 0 10px 0', color: '#7A5A30', fontSize: 14, lineHeight: 1.7, maxWidth: 760 }}>{assessment.description}</p>
                    )}
                  </div>
                </div>

                <div className="cbt-meta-grid" style={{ marginTop: 10 }}>
                  <span><Users size={15} /> Kelas {kelas?.class_name || '-'}</span>
                  <span><Timer size={15} /> {assessment.duration_minutes} menit</span>
                  <span><Target size={15} /> KKM {assessment.kkm}</span>
                  <span><Repeat size={15} /> Maks. {assessment.max_attempts} percobaan</span>
                  <span><CalendarDays size={15} /> Mulai: {formatTanggal(assessment.start_at)}</span>
                  <span><CalendarDays size={15} /> Selesai: {formatTanggal(assessment.end_at)}</span>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                  <span style={{ padding: '5px 10px', borderRadius: 10, background: '#FFFBF0', border: '2px solid #F0E2CD', fontSize: 12, fontWeight: 700, color: '#5B4326', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Shuffle size={13} /> {assessment.shuffle_questions ? 'Soal diacak' : 'Urutan soal tetap'}
                  </span>
                  <span style={{ padding: '5px 10px', borderRadius: 10, background: '#FFFBF0', border: '2px solid #F0E2CD', fontSize: 12, fontWeight: 700, color: '#5B4326', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Shuffle size={13} /> {assessment.shuffle_options ? 'Opsi diacak' : 'Urutan opsi tetap'}
                  </span>
                  <span style={{ padding: '5px 10px', borderRadius: 10, background: assessment.show_explanation ? '#E8F8F0' : '#FFFBF0', border: `2px solid ${assessment.show_explanation ? '#B7E8CC' : '#F0E2CD'}`, fontSize: 12, fontWeight: 700, color: assessment.show_explanation ? '#257A52' : '#5B4326', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Eye size={13} /> {assessment.show_explanation ? 'Pembahasan ditampilkan' : 'Pembahasan disembunyikan'}
                  </span>
                  <span style={{ padding: '5px 10px', borderRadius: 10, background: '#FFFBF0', border: '2px solid #F0E2CD', fontSize: 12, fontWeight: 700, color: '#5B4326', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <ListChecks size={13} /> {jumlahPercobaan} percobaan siswa
                  </span>
                </div>

                <div style={{ marginTop: 12, padding: '11px 13px', borderRadius: 14, background: '#FFFBF0', border: '2px solid #F0E2CD' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
                    <strong style={{ fontSize: 13, color: '#4A2C00' }}>Kelengkapan soal ujian</strong>
                    <span style={{ fontSize: 12, fontWeight: 800, color: siapTotal ? '#257A52' : '#946200' }}>
                      {jumlahSoal} / {CBT_TARGET_TOTAL} soal terpasang
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {SUBTOPICS.map((sub) => {
                      const jumlahSub = terpasang.filter((id) => questionMap.get(id)?.sub_topic === sub.label).length
                      const cukup = jumlahSub === CBT_TARGET_PER_SUBTOPIC
                      return (
                        <span key={sub.id} style={{ padding: '4px 9px', borderRadius: 9, fontSize: 12, fontWeight: 700, background: cukup ? '#E8F8F0' : '#FFF3D6', color: cukup ? '#257A52' : '#946200', border: `2px solid ${cukup ? '#B7E8CC' : '#F3D48E'}` }}>
                          {sub.shortLabel}: {jumlahSub}/{CBT_TARGET_PER_SUBTOPIC}
                        </span>
                      )
                    })}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
                  {draft && (
                    <button type="button" className="btn-primary" style={{ padding: '9px 16px', fontSize: 14, minHeight: 42 }} onClick={() => bukaEdit(assessment)} disabled={proses}>
                      <Pencil size={16} /> Edit Ujian & Soal
                    </button>
                  )}
                  {draft && (
                    <button type="button" className="btn-primary" style={{ padding: '9px 16px', fontSize: 14, minHeight: 42, background: '#3C9AD9', boxShadow: '0 5px 0 #1F6FA3' }} onClick={() => { sound.click(); cekPublikasi(assessment) }} disabled={proses}>
                      {proses ? <RefreshCw size={16} className="spin-slow" /> : <Send size={16} />} Publikasikan
                    </button>
                  )}
                  {published && (
                    <button type="button" className="btn-primary" style={{ padding: '9px 16px', fontSize: 14, minHeight: 42, background: '#FF8C42', boxShadow: '0 5px 0 #B5541A' }} onClick={() => { sound.click(); setConfirmAction({ type: 'close', assessment }) }} disabled={proses}>
                      {proses ? <RefreshCw size={16} className="spin-slow" /> : <Lock size={16} />} Tutup Ujian
                    </button>
                  )}
                  <button type="button" className="btn-secondary" style={{ padding: '9px 14px', fontSize: 13, minHeight: 42 }} onClick={() => bukaPratinjau(assessment)}>
                    <Eye size={16} /> Pratinjau
                  </button>
                  <button type="button" className="btn-secondary" style={{ padding: '9px 14px', fontSize: 13, minHeight: 42 }} onClick={() => { sound.click(); onOpenResults?.(assessment.id) }}>
                    <Trophy size={16} /> Lihat Hasil
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '9px 14px', fontSize: 13, minHeight: 42, color: bisaHapus ? '#A63A3A' : '#A58A68', opacity: bisaHapus ? 1 : 0.7 }}
                    onClick={() => { if (bisaHapus) { sound.click(); setConfirmAction({ type: 'delete', assessment }) } }}
                    disabled={!bisaHapus || proses}
                    title={bisaHapus ? 'Hapus ujian' : 'Ujian yang sudah memiliki riwayat pengerjaan tidak dapat dihapus. Tutup saja ujian ini.'}
                  >
                    <Trash2 size={16} /> Hapus
                  </button>
                </div>
                {!draft && (
                  <p style={{ margin: '10px 0 0 0', fontSize: 13, color: '#8A6A3E', lineHeight: 1.7, display: 'flex', alignItems: 'flex-start', gap: 7 }}>
                    <Lock size={14} style={{ flexShrink: 0, marginTop: 3 }} />
                    {assessment.status === 'published'
                      ? 'Ujian sedang dipublikasikan. Pengaturan dan pilihan soal terkunci; kamu hanya dapat menutup ujian.'
                      : 'Ujian sudah ditutup. Nilai siswa tetap dapat dilihat pada tab Hasil Ujian.'}
                  </p>
                )}
                {!bisaHapus && (
                  <p style={{ margin: '8px 0 0 0', fontSize: 13, color: '#8A6A3E', lineHeight: 1.7 }}>
                    Ujian ini sudah memiliki {jumlahPercobaan} riwayat percobaan sehingga tidak dapat dihapus. Gunakan tombol Tutup Ujian bila ujian sudah selesai.
                  </p>
                )}
              </article>
            )
          })}
        </div>
      )}

      <Modal
        open={editorOpen}
        onClose={tutupEditor}
        title={editing ? 'Edit Ujian CBT' : 'Buat Ujian CBT Baru'}
        subtitle="Manajemen Ujian CBT"
        maxWidth={980}
        footer={(
          <>
            <button type="button" className="btn-secondary" onClick={tutupEditor} disabled={saving}>Batal</button>
            <button type="submit" form="cbtEditorForm" className="btn-primary" disabled={saving}>
              {saving ? <RefreshCw size={17} className="spin-slow" /> : <Save size={17} />}
              {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan sebagai Draft'}
            </button>
          </>
        )}
      >
        <form id="cbtEditorForm" onSubmit={simpanUjian} style={{ display: 'grid', gap: 16 }}>
          {formError && (
            <div className="notice-error" style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{formError}</span>
            </div>
          )}

          <div className="mgmt-form-grid">
            <div className="mgmt-span-2">
              <label htmlFor="cbtTitle" style={{ display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }}>Judul ujian</label>
              <input
                id="cbtTitle"
                className="input-field"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Contoh: Ujian Akhir Struktur Lapisan Bumi"
                maxLength={120}
                disabled={saving}
              />
            </div>
            <div className="mgmt-span-2">
              <label htmlFor="cbtDescription" style={{ display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }}>Deskripsi singkat (opsional)</label>
              <textarea
                id="cbtDescription"
                className="input-field"
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Petunjuk atau catatan singkat yang akan dibaca siswa sebelum mulai."
                maxLength={400}
                style={{ resize: 'vertical' }}
                disabled={saving}
              />
            </div>
            <div className="mgmt-span-2">
              <label htmlFor="cbtClass" style={{ display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }}>Kelas peserta</label>
              <select
                id="cbtClass"
                className="input-field"
                value={form.class_id}
                onChange={(e) => setForm({ ...form, class_id: e.target.value })}
                disabled={saving}
              >
                <option value="">Pilih kelas</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.class_name} - kode {c.class_code}</option>
                ))}
              </select>
              <p style={{ margin: '6px 0 0 0', fontSize: 12.5, color: '#8A6A3E', lineHeight: 1.6 }}>
                Hanya siswa yang terdaftar di kelas ini yang dapat mengerjakan ujian.
              </p>
            </div>
          </div>

          <div className="mgmt-form-grid-3">
            <div>
              <label htmlFor="cbtDuration" style={{ display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }}>Durasi (menit)</label>
              <input
                id="cbtDuration"
                type="number"
                min={5}
                max={300}
                step={1}
                className="input-field"
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
                disabled={saving}
              />
            </div>
            <div>
              <label htmlFor="cbtAttempts" style={{ display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }}>Maks. percobaan</label>
              <input
                id="cbtAttempts"
                type="number"
                min={1}
                max={10}
                step={1}
                className="input-field"
                value={form.max_attempts}
                onChange={(e) => setForm({ ...form, max_attempts: e.target.value })}
                disabled={saving}
              />
            </div>
            <div>
              <label htmlFor="cbtKkm" style={{ display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }}>KKM</label>
              <input
                id="cbtKkm"
                type="number"
                min={0}
                max={100}
                step={1}
                className="input-field"
                value={form.kkm}
                onChange={(e) => setForm({ ...form, kkm: e.target.value })}
                disabled={saving}
              />
            </div>
          </div>

          <div className="mgmt-form-grid">
            <div>
              <label htmlFor="cbtStart" style={{ display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }}>Waktu mulai</label>
              <input
                id="cbtStart"
                type="datetime-local"
                className="input-field"
                value={form.start_at}
                onChange={(e) => setForm({ ...form, start_at: e.target.value })}
                disabled={saving}
              />
            </div>
            <div>
              <label htmlFor="cbtEnd" style={{ display: 'block', fontWeight: 700, marginBottom: 6, color: '#5B4326', fontSize: 14 }}>Waktu selesai</label>
              <input
                id="cbtEnd"
                type="datetime-local"
                className="input-field"
                value={form.end_at}
                onChange={(e) => setForm({ ...form, end_at: e.target.value })}
                disabled={saving}
              />
            </div>
          </div>
          <p style={{ margin: '-6px 0 0 0', fontSize: 12.5, color: '#8A6A3E', lineHeight: 1.6 }}>
            Waktu mengikuti zona waktu perangkat ini. Siswa hanya dapat memulai ujian di antara waktu mulai dan waktu selesai.
          </p>

          <div className="mgmt-toggle-grid">
            <label className="mgmt-toggle">
              <input
                type="checkbox"
                checked={form.shuffle_questions}
                onChange={(e) => setForm({ ...form, shuffle_questions: e.target.checked })}
                disabled={saving}
              />
              <span>
                <strong>Acak urutan soal</strong>
                <small>Setiap siswa mendapat urutan nomor soal yang berbeda.</small>
              </span>
            </label>
            <label className="mgmt-toggle">
              <input
                type="checkbox"
                checked={form.shuffle_options}
                onChange={(e) => setForm({ ...form, shuffle_options: e.target.checked })}
                disabled={saving}
              />
              <span>
                <strong>Acak urutan pilihan</strong>
                <small>Pilihan A sampai D ditampilkan dalam urutan acak untuk setiap soal.</small>
              </span>
            </label>
            <label className="mgmt-toggle">
              <input
                type="checkbox"
                checked={form.show_explanation}
                onChange={(e) => setForm({ ...form, show_explanation: e.target.checked })}
                disabled={saving}
              />
              <span>
                <strong>Tampilkan pembahasan setelah ujian</strong>
                <small>Bila dimatikan, siswa hanya melihat nilai dan status kelulusan tanpa pembahasan.</small>
              </span>
            </label>
          </div>

          <div className="mgmt-picker">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0 }}>
                <h4 style={{ margin: '0 0 4px 0', fontSize: 18, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ListChecks size={18} /> Pilih Soal Ujian
                </h4>
                <p style={{ margin: 0, color: '#7A5A30', fontSize: 13.5, lineHeight: 1.7 }}>
                  Pilih tepat {CBT_TARGET_TOTAL} soal, yaitu {CBT_TARGET_PER_SUBTOPIC} soal dari setiap subtopik. Pilihan soal disimpan bersama draft ujian.
                </p>
              </div>
              <span style={{
                padding: '6px 12px', borderRadius: 999, fontSize: 13, fontWeight: 800, whiteSpace: 'nowrap',
                background: siapTotal ? '#E2F8EC' : '#FFF3D6',
                color: siapTotal ? '#257A52' : '#946200',
                border: `2px solid ${siapTotal ? '#B8E8CC' : '#F3D48E'}`,
              }}>
                {selectedIds.length} / {CBT_TARGET_TOTAL} soal dipilih
              </span>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
              <button type="button" className="btn-secondary" style={{ padding: '8px 13px', fontSize: 13, minHeight: 40 }} onClick={pilihOtomatis} disabled={saving || cbtQuestions.length === 0}>
                <Shuffle size={15} /> Pilih 10 per Subtopik
              </button>
              <button type="button" className="btn-secondary" style={{ padding: '8px 13px', fontSize: 13, minHeight: 40 }} onClick={kosongkanPilihan} disabled={saving || selectedIds.length === 0}>
                <XCircle size={15} /> Kosongkan Pilihan
              </button>
            </div>

            {pickerMsg && (
              <div className="notice-warning" style={{ marginTop: 10, display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                <Info size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{pickerMsg}</span>
              </div>
            )}

            <div className="mgmt-picker-tabs" role="tablist" aria-label="Subtopik soal CBT">
              {SUBTOPICS.map((sub) => {
                const aktif = pickerSubtopic === sub.label
                const dipilih = selectedMap[sub.label] || 0
                const tersedia = soalPerSubtopicTersedia[sub.label] || 0
                const cukup = dipilih === CBT_TARGET_PER_SUBTOPIC
                return (
                  <button
                    key={sub.id}
                    type="button"
                    role="tab"
                    aria-selected={aktif}
                    className="mgmt-picker-tab"
                    onClick={() => { sound.click(); setPickerSubtopic(sub.label); setPickerMsg('') }}
                    style={aktif ? { borderColor: sub.accent, background: sub.soft } : undefined}
                  >
                    <span className="mgmt-picker-tab-title">{sub.shortLabel}</span>
                    <span className="mgmt-picker-tab-meta" style={{ color: cukup ? '#257A52' : '#8A6A3E', fontWeight: cukup ? 800 : 700 }}>
                      {dipilih}/{CBT_TARGET_PER_SUBTOPIC} dipilih - {tersedia} tersedia
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mgmt-picker-list">
              {pickerQuestions.length === 0 ? (
                <div style={{ padding: '20px 16px', borderRadius: 14, background: '#FFFBF0', border: '2px dashed #E4D5C0', color: '#7A5A30', textAlign: 'center', lineHeight: 1.7 }}>
                  Belum ada soal CBT untuk subtopik ini. Tambahkan soal melalui tab Manajemen Soal CBT terlebih dahulu.
                </div>
              ) : (
                pickerQuestions.map((q, idx) => {
                  const dipilih = selectedSet.has(q.id)
                  const batasSub = (selectedMap[q.sub_topic] || 0) >= CBT_TARGET_PER_SUBTOPIC
                  const batasTotal = selectedIds.length >= CBT_TARGET_TOTAL
                  const terkunci = !dipilih && (batasSub || batasTotal)
                  const kunciTeks = q.options?.[q.correct_answer] || ''
                  return (
                    <button
                      key={q.id}
                      type="button"
                      className={`mgmt-picker-row${dipilih ? ' selected' : ''}`}
                      onClick={() => toggleSoal(q)}
                      aria-pressed={dipilih}
                      title={terkunci ? 'Batas pilihan subtopik atau total sudah tercapai. Lepaskan soal lain terlebih dahulu.' : undefined}
                      style={terkunci ? { opacity: 0.55 } : undefined}
                    >
                      <span className={`mgmt-picker-check${dipilih ? ' checked' : ''}`} aria-hidden="true">
                        {dipilih && <CheckCircle2 size={16} />}
                      </span>
                      <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                        <span style={{ display: 'block', fontWeight: 700, color: '#4A2C00', lineHeight: 1.6 }}>
                          {idx + 1}. {q.question_text}
                        </span>
                        <span style={{ display: 'block', marginTop: 4, fontSize: 12.5, color: '#7A5A30', lineHeight: 1.55 }}>
                          Kunci {q.correct_answer}: {kunciTeks.length > 100 ? `${kunciTeks.slice(0, 100)}...` : kunciTeks}
                        </span>
                      </span>
                      {dipilih && <span className="mgmt-picker-selected">Dipilih</span>}
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(validationModal)}
        onClose={() => setValidationModal(null)}
        title="Ujian belum dapat dipublikasikan"
        subtitle="Validasi Publikasi"
        maxWidth={560}
        footer={(
          <button type="button" className="btn-primary" onClick={() => { sound.back(); setValidationModal(null) }}>
            Mengerti
          </button>
        )}
      >
        <p style={{ margin: 0, color: '#5B4326', lineHeight: 1.8 }}>
          Ujian <strong>{validationModal?.assessment?.title || 'CBT'}</strong> belum memenuhi syarat publikasi. Perbaiki hal berikut terlebih dahulu:
        </p>
        <ul style={{ margin: '12px 0 0 0', padding: '0 0 0 20px', display: 'grid', gap: 8, color: '#8F2F2F', fontWeight: 600, lineHeight: 1.7 }}>
          {(validationModal?.errors || []).map((pesan, i) => (
            <li key={i}>{pesan}</li>
          ))}
        </ul>
        <p style={{ margin: '14px 0 0 0', fontSize: 13, color: '#8A6A3E', lineHeight: 1.7 }}>
          Buka Edit Ujian untuk melengkapi pilihan soal, atau tambahkan soal di tab Manajemen Soal CBT bila stok soal masih kurang. Ujian tetap tersimpan sebagai Draft.
        </p>
      </Modal>

      <Modal
        open={Boolean(confirmAction)}
        onClose={() => { if (!processingId) setConfirmAction(null) }}
        title={confirmAction?.type === 'publish' ? 'Publikasikan ujian ini?' : confirmAction?.type === 'close' ? 'Tutup ujian ini?' : 'Hapus ujian ini?'}
        subtitle="Konfirmasi"
        maxWidth={500}
        footer={(
          <>
            <button type="button" className="btn-secondary" onClick={() => { sound.back(); setConfirmAction(null) }} disabled={Boolean(processingId)}>Batal</button>
            <button
              type="button"
              className="btn-primary"
              style={confirmAction?.type === 'publish'
                ? { background: '#3C9AD9', boxShadow: '0 5px 0 #1F6FA3' }
                : confirmAction?.type === 'close'
                  ? { background: '#FF8C42', boxShadow: '0 5px 0 #B5541A' }
                  : { background: '#FF6B5E', boxShadow: '0 5px 0 #D94C41' }}
              onClick={jalankanAksi}
              disabled={Boolean(processingId)}
            >
              {processingId
                ? <RefreshCw size={17} className="spin-slow" />
                : confirmAction?.type === 'publish'
                  ? <Send size={17} />
                  : confirmAction?.type === 'close'
                    ? <Lock size={17} />
                    : <Trash2 size={17} />}
              {processingId
                ? 'Memproses...'
                : confirmAction?.type === 'publish'
                  ? 'Ya, Publikasikan'
                  : confirmAction?.type === 'close'
                    ? 'Ya, Tutup Ujian'
                    : 'Ya, Hapus Ujian'}
            </button>
          </>
        )}
      >
        {confirmAction?.type === 'publish' && (
          <>
            <p style={{ margin: 0, color: '#5B4326', lineHeight: 1.8 }}>
              Ujian <strong>{confirmAction?.assessment?.title}</strong> akan dipublikasikan untuk kelas <strong>{kelasMap.get(confirmAction?.assessment?.class_id)?.class_name || '-'}</strong>.
            </p>
            <p style={{ margin: '10px 0 0 0', color: '#5B4326', lineHeight: 1.8 }}>
              Setelah dipublikasikan, pengaturan ujian dan pilihan soal terkunci agar penilaian tetap adil. Siswa dapat mulai mengerjakan sesuai jadwal yang kamu tentukan.
            </p>
          </>
        )}
        {confirmAction?.type === 'close' && (
          <>
            <p style={{ margin: 0, color: '#5B4326', lineHeight: 1.8 }}>
              Ujian <strong>{confirmAction?.assessment?.title}</strong> akan ditutup sekarang.
            </p>
            <p style={{ margin: '10px 0 0 0', color: '#5B4326', lineHeight: 1.8 }}>
              Siswa yang masih mengerjakan akan diselesaikan otomatis berdasarkan jawaban yang sudah tersimpan. Ujian yang sudah ditutup tidak dapat dibuka kembali, tetapi nilai siswa tetap dapat dilihat di tab Hasil Ujian.
            </p>
          </>
        )}
        {confirmAction?.type === 'delete' && (
          <>
            <p style={{ margin: 0, color: '#5B4326', lineHeight: 1.8 }}>
              Ujian <strong>{confirmAction?.assessment?.title}</strong> akan dihapus permanen beserta pilihan soalnya.
            </p>
            <p style={{ margin: '10px 0 0 0', color: '#5B4326', lineHeight: 1.8 }}>
              Ujian ini belum memiliki riwayat percobaan siswa sehingga masih boleh dihapus. Tindakan ini tidak dapat dibatalkan.
            </p>
          </>
        )}
      </Modal>

      <Modal
        open={Boolean(previewTarget)}
        onClose={() => setPreviewTarget(null)}
        title={previewTarget?.assessment?.title || 'Pratinjau Ujian'}
        subtitle="Pratinjau Soal Ujian"
        maxWidth={900}
        footer={(
          <button type="button" className="btn-secondary" onClick={() => { sound.back(); setPreviewTarget(null) }}>
            Tutup Pratinjau
          </button>
        )}
      >
        {previewTarget && (
          <>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <span className="chip" style={{ fontSize: 13 }}><ListChecks size={15} /> {previewTarget.soal.length} / {CBT_TARGET_TOTAL} soal</span>
              <span className="chip" style={{ fontSize: 13 }}><Timer size={15} /> {previewTarget.assessment.duration_minutes} menit</span>
              <span className="chip" style={{ fontSize: 13 }}><Target size={15} /> KKM {previewTarget.assessment.kkm}</span>
              <span className="chip" style={{ fontSize: 13 }}><Repeat size={15} /> Maks. {previewTarget.assessment.max_attempts} percobaan</span>
              <span className="chip" style={{ fontSize: 13 }}><Shuffle size={15} /> {previewTarget.assessment.shuffle_questions ? 'Soal diacak' : 'Urutan soal tetap'}</span>
              <span className="chip" style={{ fontSize: 13 }}><Eye size={15} /> {previewTarget.assessment.show_explanation ? 'Pembahasan ditampilkan' : 'Pembahasan disembunyikan'}</span>
            </div>

            {previewTarget.soal.length !== CBT_TARGET_TOTAL && (
              <div className="notice-warning" style={{ marginBottom: 14, display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Pratinjau baru memuat {previewTarget.soal.length} dari target {CBT_TARGET_TOTAL} soal. Ujian belum dapat dipublikasikan sampai seluruh soal dan subtopik terpenuhi.
                </span>
              </div>
            )}

            {previewTarget.soal.length === 0 ? (
              <div style={{ padding: '22px 16px', borderRadius: 16, background: '#FFFBF0', border: '2px dashed #E4D5C0', color: '#7A5A30', textAlign: 'center', lineHeight: 1.8 }}>
                Belum ada soal yang dipilih untuk ujian ini. Buka Edit Ujian untuk memilih soal terlebih dahulu.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 18 }}>
                {SUBTOPICS.map((sub) => {
                  const daftar = previewTarget.soal.filter((q) => q.sub_topic === sub.label)
                  if (daftar.length === 0) return null
                  return (
                    <div key={sub.id}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
                        <h4 style={{ margin: 0, fontSize: 17, fontFamily: 'Fredoka, sans-serif', color: '#4A2C00' }}>{sub.label}</h4>
                        <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 12, fontWeight: 800, background: daftar.length === CBT_TARGET_PER_SUBTOPIC ? '#E2F8EC' : '#FFF3D6', color: daftar.length === CBT_TARGET_PER_SUBTOPIC ? '#257A52' : '#946200', border: `2px solid ${daftar.length === CBT_TARGET_PER_SUBTOPIC ? '#B8E8CC' : '#F3D48E'}` }}>
                          {daftar.length} / {CBT_TARGET_PER_SUBTOPIC} soal
                        </span>
                      </div>
                      <div style={{ display: 'grid', gap: 10 }}>
                        {daftar.map((q, idx) => (
                          <article key={q.id} style={{ border: '2px solid #F0E2CD', borderRadius: 16, padding: 15, background: '#FFFBF0' }}>
                            <p style={{ margin: '0 0 10px 0', color: '#4A2C00', fontWeight: 700, lineHeight: 1.75 }}>
                              <span style={{ color: '#8A6A3E', marginRight: 6 }}>{idx + 1}.</span>
                              {q.question_text}
                            </p>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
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
                                <BookOpen size={16} style={{ color: '#8A6A3E', flexShrink: 0, marginTop: 3 }} />
                                <p style={{ margin: 0, fontSize: 13.5, color: '#5B4326', lineHeight: 1.7 }}>
                                  <strong>Pembahasan:</strong> {q.explanation}
                                </p>
                              </div>
                            )}
                          </article>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}
      </Modal>
    </div>
  )
}
