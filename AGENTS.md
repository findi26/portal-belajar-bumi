# AGENTS.md — Panduan Pengembangan AI Agent
**Proyek:** Kelas Digital: Petualangan Bawah Tanah Bumi  
**Repositori Utama (Portal & Dashboard):** `https://github.com/findi26/portal-belajar-bumi`  
**Repositori Game (Modul Terintegrasi):** `https://github.com/findi26/petualangan-bumi`  
**Target Kurikulum:** IPAS Kelas V SD (Semester Genap) — Topik: Struktur Lapisan Bumi (Berbasis Kerangka TPACK)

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
  - `role = 'siswa'` -> Hanya bisa mengakses `/siswa/*` (Materi, Video, Simulasi, Game, Bank Soal).
  - `role = 'guru'` -> Hanya bisa mengakses `/guru/*` (Manajemen Kelas, Nilai Murid, Bank Soal, Soal Game, Kunci Jawaban).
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
- `category` (TEXT: `'bank_soal'` | `'game_kuis'`)
- `sub_topic` (TEXT: `'Susunan Lapisan Bumi'` | `'Karakteristik Lapisan'` | `'Pergerakan Mantel & Lempeng'`)
- `question_text` (TEXT)
- `options` (JSONB: `{"A": "...", "B": "...", "C": "...", "D": "..."}`)
- `correct_answer` (TEXT: `'A'` | `'B'` | `'C'` | `'D'`)
- `explanation` (TEXT, pembahasan kunci jawaban)
- `created_by` (UUID, FK ke `profiles.id`)

### D. `student_scores`
- `id` (UUID, PK)
- `student_id` (UUID, FK ke `profiles.id`)
- `activity_type` (TEXT: `'game_petualangan'` | `'bank_soal'` | `'simulasi_drag_drop'`)
- `score` (INTEGER)
- `max_score` (INTEGER)
- `details` (JSONB, menyimpan riwayat jawaban atau urutan lapisan pada simulasi)
- `completed_at` (TIMESTAMPTZ)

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
6. **Bank Soal Evaluasi:**
   - Render soal latihan dari tabel `questions` dengan filter `category = 'bank_soal'`.
   - Tampilkan pembahasan (`explanation`) setelah selesai dan simpan nilai ke `student_scores` (`activity_type = 'bank_soal'`).

### 4.3. Dashboard Utama Guru (`/guru`)
Bangun 5 tab/halaman manajemen CRUD penuh yang terhubung ke Supabase:
1. **Pengelolaan Kelas:** Buat kelas baru, generate `class_code` unik otomatis (6 karakter alfanumerik), dan lihat daftar siswa per kelas.
2. **Pengelolaan Bank Soal:** CRUD soal dengan `category = 'bank_soal'`.
3. **Pengelolaan Soal Game:** CRUD soal dengan `category = 'game_kuis'` agar guru bisa memperbarui soal di dalam game secara dinamis.
4. **Pengelolaan Kunci Jawaban:** Antarmuka khusus untuk mengatur/memperbarui `correct_answer` (`A/B/C/D`) dan `explanation` untuk seluruh soal.
5. **Pengelolaan Hasil Nilai Murid:** Tabel rekap nilai gabungan (Simulasi Drag & Drop, Game Petualangan, Bank Soal) yang dapat difilter berdasarkan `class_id` dan diekspor ke file CSV.

---

## 5. Konvensi Kode & Larangan (Do's & Don'ts)
- **DO:** Gunakan `lucide-react` untuk ikon bertema edukasi/sains dan animasi halus (`framer-motion` atau transisi CSS) agar menarik bagi siswa SD.
- **DO:** Pastikan semua kueri Supabase menangani state `loading` dan `error` dengan pesan ramah pengguna dalam Bahasa Indonesia.
- **DO:** Pastikan komponen Simulasi Drag & Drop mendukung layar sentuh (*touch events* / pointer events) agar dapat dimainkan di tablet/layar sentuh kelas.
- **DON'T:** Jangan *hardcode* soal kuis di dalam kode game atau komponen Bank Soal; seluruh soal wajib diambil dari tabel `questions` di Supabase.
- **DON'T:** Jangan biarkan rute `/siswa` atau `/guru` terbuka tanpa pengecekan autentikasi dan pengecekan `role` pada tabel `profiles`.
