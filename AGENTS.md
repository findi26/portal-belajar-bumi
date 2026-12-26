# AGENTS.md - Panduan Pengembangan AI Agent
**Proyek:** Kelas Digital: Petualangan Bawah Tanah Bumi  
**Repositori Utama (Portal & Dashboard):** `https://github.com/findi26/portal-belajar-bumi`  
**Repositori Game (Modul Terintegrasi):** `https://github.com/findi26/petualangan-bumi`  
**Target Kurikulum:** IPAS Kelas V SD (Semester Genap), Topik: Struktur Lapisan Bumi (Berbasis Kerangka TPACK)

---

## 1. Peran & Konteks Proyek untuk AI Agent
Anda bertindak sebagai *Senior Full-Stack Web & EdTech Developer* yang bertugas menggabungkan repositori game (`petualangan-bumi`) dan dashboard portal belajar (`portal-belajar-bumi`) menjadi satu aplikasi web terpadu menggunakan **Supabase** sebagai backend tunggal.

Setiap komponen, halaman, alur pengguna, dan kueri database HARUS mematuhi:
1. **Kerangka Pemetaan TPACK** (4 sub-topik: Scrapbook Digital, Poster Interaktif, Video Animasi Pergerakan Mantel, dan Simulasi Drag & Drop Penampang Bumi)[cite: 2, 3, 4].
2. **Desain Antarmuka Ramah Anak SD (Usia 10–11 Tahun):** Ceria, ilustratif, menggunakan font bulat (*Fredoka* / *Nunito*), kontras tinggi, tombol besar, dan bahasa Indonesia yang hangat serta memotivasi.
3. **Aturan Gatekeeper Autentikasi:** Semua fitur interaktif di Landing Page wajib dikunci untuk pengguna yang belum login.

---

## 2. Arsitektur & Aturan Penggabungan Repositori
- **Single Codebase Strategy:** Integrasikan seluruh aset dan logika game dari `petualangan-bumi` ke dalam direktori `src/components/game/` pada repositori `portal-belajar-bumi`.
- **Single Supabase Instance:** Hanya gunakan SATU instance `supabaseClient` (`src/lib/supabaseClient.js`) dengan variabel lingkungan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`. Dilarang membuat koneksi database terpisah untuk modul game.
- **Role-Based Access Control (RBAC):**
  - `role = 'siswa'` -> Hanya bisa mengakses `/siswa/*` dengan 9 menu: Scrapbook Digital, Poster Interaktif, Video Pembelajaran, Misi Inti Bumi, Game Petualangan, Bank Soal, Ujian CBT, Riwayat Nilai, dan Profil.
  - `role = 'guru'` -> Hanya bisa mengakses `/guru/*` dengan 10 tab: Kelas, Bank Soal, Manajemen Soal CBT, Manajemen Ujian CBT, Hasil Ujian, Rekap Nilai, Soal Game, Kunci Jawaban, Learning Analytics, dan Profil.
  - Pengguna belum login (`session === null`) -> Hanya bisa melihat tampilan statis/pratinjau di `/` (Landing Page) dan halaman `/login` atau `/register`.

---

## 3. Skema Database Supabase (Sumber Kebenaran / Source of Truth)
Saat membuat kueri `supabase.from(...)`, gunakan nama tabel dan kolom berikut secara persis:

### A. `profiles`
- `id` (UUID, PK, referensi ke `auth.users.id`)
- `full_name` (TEXT)
- `role` (TEXT: `'siswa'` | `'guru'`)
- `class_id` (UUID, FK ke `classes.id`, nullable untuk guru)
- `created_at` (TIMESTAMPTZ)

### B. `classes`
- `id` (UUID, PK)
- `class_name` (TEXT, misal: `"Kelas V-A"`)
- `class_code` (TEXT, UNIQUE, kode pendaftaran siswa)
- `teacher_id` (UUID, FK ke `profiles.id`)
- `created_at` (TIMESTAMPTZ)

### C. `questions`
- `id` (UUID, PK)
- `category` (TEXT: `'bank_soal'` | `'game_kuis'` | `'cbt'`)
- `sub_topic` (TEXT, untuk `bank_soal` dan `cbt` wajib salah satu dari empat subtopik kanonik):
  - `'Pengertian dan Susunan Lapisan Bumi'`
  - `'Karakteristik Tiap Lapisan Bumi'`
  - `'Pergerakan Material Mantel dan Lempeng Bumi'`
  - `'Mengidentifikasi dan Mengurutkan Struktur Bumi'`
- `question_text` (TEXT)
- `options` (JSONB: `{"A": "...", "B": "...", "C": "...", "D": "..."}`)
- `correct_answer` (TEXT: `'A'` | `'B'` | `'C'` | `'D'`)
- `explanation` (TEXT, pembahasan kunci jawaban)
- `created_by` (UUID, FK ke `profiles.id`, nullable untuk soal seed)

### D. `student_scores`
- `id` (UUID, PK)
- `student_id` (UUID, FK ke `profiles.id`)
- `activity_type` (TEXT: `'game_petualangan'` | `'bank_soal'` | `'simulasi_drag_drop'` | `'cbt'`)
- `score` (INTEGER)
- `max_score` (INTEGER)
- `details` (JSONB, menyimpan riwayat jawaban, subtopik Bank Soal, atau ringkasan hasil CBT)
- `completed_at` (TIMESTAMPTZ)
- `cbt_attempt_id` (UUID, FK ke `cbt_attempts.id`, unik; hanya diisi oleh RPC finalisasi CBT)

### E. Tabel CBT (migrasi `supabase/migrations/202612260001_bank_soal_cbt_schema.sql`)
- `cbt_assessments`: `id`, `teacher_id`, `class_id`, `title`, `description`, `start_at`, `end_at`, `duration_minutes` (5-300), `max_attempts` (1-10), `kkm` (0-100), `shuffle_questions`, `shuffle_options`, `show_explanation`, `status` (`draft` | `published` | `closed`), `published_at`, `closed_at`, `created_at`, `updated_at`.
- `cbt_assessment_questions`: `assessment_id`, `question_id`, `position`, `created_at`.
- `cbt_attempts`: `id`, `assessment_id`, `student_id`, `class_id`, `attempt_number`, `status` (`in_progress` | `submitted`), `started_at`, `expires_at`, `submitted_at`, `last_saved_at`, `score`, `correct_count`, `total_questions`, `passed`, `question_order`, `option_orders`, `created_at`.
- `cbt_answers`: `attempt_id`, `question_id`, `selected_answer`, `is_correct`, `is_flagged`, `answered_at`, `updated_at`.

### F. RPC CBT (migrasi `supabase/migrations/202612260002_bank_soal_cbt_rpc.sql`)
- Siswa: `cbt_start_attempt(p_assessment_id)`, `cbt_get_attempt(p_attempt_id)`, `cbt_save_answer(p_attempt_id, p_question_id, p_selected_answer, p_is_flagged)`, `cbt_submit_attempt(p_attempt_id)`, `cbt_get_result(p_attempt_id)`.
- Guru: `cbt_validate_assessment(p_assessment_id)`, `cbt_publish_assessment(p_assessment_id)`, `cbt_close_assessment(p_assessment_id)`, `cbt_delete_assessment(p_assessment_id)`, `cbt_teacher_results(p_assessment_id)`.
- Semua RPC mengembalikan JSONB dengan penanda `ok`. Penilaian, kepemilikan, kelas, publikasi, tenggat, dan batas percobaan divalidasi di database memakai `auth.uid()`.
- Kunci jawaban soal `cbt` tidak pernah dikirim ke browser siswa saat ujian. Pembahasan di hasil hanya disertakan jika `show_explanation` aktif atau pemanggil adalah guru pemilik ujian.
- Rincian lengkap: `supabase/README.md`. Migrasi harus dijalankan berurutan 001, 002, lalu 003.

---

## 4. Spesifikasi Wajib Per Halaman (Strict Implementation Rules)

### 4.1. Landing Page (`/`)
1. **Hero Greeting:** Wajib menampilkan teks sapaan utama:  
   `"Halo Selamat Datang di Kelas Digital Petualangan Bawah Tanah Bumi"`
2. **Tujuan & Petunjuk Pembelajaran:** Tampilkan bagian khusus berisi tujuan pembelajaran IPAS Kelas V dan langkah-langkah belajar bagi siswa.
3. **Video Cuplikan (Spoiler/Preview):** Tampilkan pemutar video cuplikan (`spoiler-bumi.mp4`) di area hero/preview dan jalankan otomatis (autoplay muted) saat halaman dibuka.
4. **Pratinjau 3 Media Utama TPACK:**
   - Kartu/pratinjau **Poster Interaktif**.
   - Kartu/pratinjau **Scrapbook Digital**.
   - Kartu/pratinjau **Simulasi Drag & Drop Penampang Bumi**.
5. **Global Click Gatekeeper (WAJIB):**
   - Bungkus elemen interaktif di Landing Page dengan handler pengecekan sesi login.
   - Jika pengguna **belum login** mengklik tombol mulai, kartu materi, poster, scrapbook, simulasi, atau pemutar penuh, **cegah aksi default** dan tampilkan `AuthGuardModal` ramah anak yang mengarahkan ke **Login** atau **Daftar Akun**.

### 4.2. Dashboard Utama Siswa (`/siswa`)
Susun navigasi dan modul sesuai alur pedagogi TPACK:
1. **Scrapbook Digital:** Komponen buku interaktif berisi teks singkat dan ilustrasi 4 susunan lapisan bumi (Kerak, Mantel, Inti Luar, Inti Dalam)[cite: 3].
2. **Poster Gambar Digital Interaktif:** Penampang bumi dengan *hotspot* interaktif yang menampilkan **ketebalan**, **suhu**, dan **bahan penyusun** setiap lapisan[cite: 3, 4].
3. **Video Pembelajaran Interaktif:** Embed video interaktif Lumi menggunakan URL embed resmi:  
   `https://app.lumi.education/api/v1/run/AqqJvd/embed?type=run`  
   Tautan halaman penuh: `https://app.lumi.education/run/AqqJvd`. Sertakan panduan pertanyaan observasi mengenai hubungan pergerakan material mantel dengan pergerakan lempeng bumi serta tombol cadangan untuk membuka video di tab baru[cite: 3, 4].
4. **Simulasi Drag & Drop Penampang Bumi:**
   - Menampilkan model penampang bumi interaktif[cite: 4].
   - Siswa dapat menyeret (*drag-and-drop*) nama/komponen lapisan ke posisi yang sesuai dan mengurutkannya dari luar ke dalam[cite: 4].
   - **Fitur Wajib Presentasi:** Sediakan tombol **"Mode Presentasi Hasil Pengamatan"** yang merangkum hasil susunan dan catatan pengamatan siswa ke layar penuh untuk dipresentasikan di depan kelas, sekaligus menyimpan skor ke `student_scores` (`activity_type = 'simulasi_drag_drop'`)[cite: 4].
5. **Game Petualangan Bumi:**
   - Render komponen game dari repo `petualangan-bumi`.
   - Ambil pertanyaan kuis game dari tabel `questions` dengan filter `category = 'game_kuis'`.
   - Simpan skor akhir ke tabel `student_scores` (`activity_type = 'game_petualangan'`).
6. **Bank Soal Mandiri (Latihan):**
   - Menu `banksoal` menampilkan 4 kartu subtopik kanonik dengan jumlah soal, status latihan, nilai terakhir, dan nilai terbaik.
   - Setiap subtopik berisi 10 soal pilihan ganda A-D dari tabel `questions` dengan `category = 'bank_soal'`, tanpa timer, dapat diulang, dengan navigasi soal dan progres.
   - Nilai langsung 0-100, kunci jawaban, dan pembahasan ditampilkan setelah selesai.
   - Riwayat disimpan ke `student_scores` dengan `activity_type = 'bank_soal'` dan `details.subtopic` berisi label subtopik kanonik.
7. **Ujian CBT (menu `cbt`):**
   - Tahap evaluasi akhir setelah Bank Soal. Hanya ujian berstatus Dipublikasikan untuk kelas siswa yang dapat dikerjakan.
   - 40 soal (10 per subtopik) dengan timer, navigasi 1-40 (abu-abu belum dijawab, biru sudah dijawab, kuning ditandai, penanda aktif), simpan otomatis, lanjut setelah refresh, kumpul otomatis saat waktu habis, dan konfirmasi pengumpulan.
   - Jawaban terkunci setelah dikumpulkan. Nilai dan status LULUS atau BELUM LULUS mengikuti KKM. Pembahasan hanya tampil jika guru mengaktifkan `show_explanation`.
   - Semua panggilan memakai RPC `cbt_*`; frontend tidak boleh membaca tabel `questions` kategori `cbt` atau `cbt_answers` secara langsung.
8. **Riwayat Nilai (menu `riwayat`):** Menggabungkan nilai dari `student_scores` (termasuk CBT) dengan ringkasan dan filter jenis aktivitas.
9. **Profil (menu `profil`):** Menampilkan data akun dan kelas, serta memungkinkan perubahan nama tampilan. Peran tidak dapat diubah dari aplikasi.

### 4.3. Dashboard Utama Guru (`/guru`)
Bangun 10 tab manajemen yang terhubung ke Supabase:
1. **Kelas:** Buat kelas baru, generate `class_code` unik otomatis (6 karakter alfanumerik), dan lihat daftar siswa per kelas.
2. **Bank Soal:** CRUD soal `category = 'bank_soal'` dengan subtopik kanonik, empat pilihan, kunci, pembahasan, dan indikator kelengkapan 10 soal per subtopik.
3. **Manajemen Soal CBT:** CRUD soal `category = 'cbt'` dengan indikator kelengkapan 10 soal per subtopik.
4. **Manajemen Ujian CBT:** CRUD ujian (judul, deskripsi, kelas, waktu mulai dan selesai, durasi, batas percobaan, KKM, acak soal dan pilihan, tampilkan pembahasan), pemilih soal dengan batas 10 per subtopik dan 40 total, pratinjau, publikasi, penutupan, dan penghapusan hanya jika belum ada percobaan.
   - Publikasi wajib lolos validasi: tepat 40 soal `cbt`, 10 dari setiap subtopik, empat pilihan lengkap, satu kunci valid. Jika gagal, tampilkan daftar kesalahan yang jelas dan pertahankan status Draft.
   - Ujian non-Draft terkunci (hanya boleh ditutup, dipratinjau, atau dilihat hasilnya). Soal CBT yang terpasang pada ujian non-Draft tidak dapat diubah atau dihapus.
5. **Hasil Ujian:** Statistik peserta (total, lulus, belum lulus, rata-rata, tertinggi, terendah, persentase ketuntasan), grafik distribusi nilai, filter ujian/kelas/status, pencarian nama, pengurutan nilai, tabel No, Nama Siswa, Kelas, Nilai, KKM, Status, Tanggal, riwayat percobaan per siswa, detail jawaban via `cbt_get_result`, serta ekspor CSV dan Excel.
6. **Rekap Nilai:** Tabel rekap nilai per kelas untuk Misi Inti Bumi, Game Petualangan, Bank Soal, dan nilai terbaik Ujian CBT; dapat diekspor ke CSV atau Excel.
7. **Soal Game:** CRUD soal `category = 'game_kuis'` agar guru bisa memperbarui soal di dalam game secara dinamis.
8. **Kunci Jawaban:** Antarmuka untuk memperbarui `correct_answer` (`A/B/C/D`) dan `explanation` untuk seluruh soal. Soal CBT yang terpasang pada ujian non-Draft akan ditolak database dengan pesan yang jelas.
9. **Learning Analytics:** Ringkasan aktivitas belajar siswa, termasuk modul `cbt`.
10. **Profil:** Data akun guru, ringkasan kelas dan soal, serta perubahan nama tampilan.

---

## 5. Konvensi Kode & Larangan (Do's & Don'ts)
- **DO:** Gunakan `lucide-react` untuk ikon bertema edukasi/sains dan animasi halus (`framer-motion` atau transisi CSS) agar menarik bagi siswa SD.
- **DO:** Pastikan semua kueri Supabase menangani state `loading` dan `error` dengan pesan ramah pengguna dalam Bahasa Indonesia.
- **DO:** Pastikan komponen Simulasi Drag & Drop mendukung layar sentuh (*touch events* / pointer events) agar dapat dimainkan di tablet/layar sentuh kelas.
- **DO:** Gunakan `src/lib/curriculum.js` sebagai sumber label empat subtopik kanonik dan target jumlah soal (10 per subtopik, 40 soal CBT).
- **DO:** Gunakan `src/lib/cbt.js` untuk helper tanggal, fase ujian, statistik, ekspor CSV/Excel, dan pemetaan pesan error database.
- **DON'T:** Jangan *hardcode* soal kuis di dalam kode game atau komponen Bank Soal; seluruh soal wajib diambil dari tabel `questions` di Supabase.
- **DON'T:** Jangan biarkan rute `/siswa` atau `/guru` terbuka tanpa pengecekan autentikasi dan pengecekan `role` pada tabel `profiles`.
- **DON'T:** Jangan menaruh `service_role` key di frontend, jangan menilai CBT di sisi klien, dan jangan mengirim `correct_answer` ke browser siswa saat ujian CBT berlangsung.
- **DON'T:** Jangan menambah tabel atau RPC CBT tanpa memperbarui migrasi di `supabase/migrations/` dan dokumentasi `supabase/README.md`.
