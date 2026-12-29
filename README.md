# 🌍 Kelas Digital: Petualangan Bawah Tanah Bumi

Platform pembelajaran web interaktif berbasis **Game-Based Learning** dan kerangka kerja **TPACK** (*Technological Pedagogical Content Knowledge*) untuk mata pelajaran **IPAS Kelas V SD (Semester Genap)** dengan topik **Struktur Lapisan Bumi**.

Proyek ini menyatukan dua repositori GitHub menjadi satu ekosistem terpadu menggunakan **Supabase** sebagai backend tunggal:
- **Portal Pembelajaran & Dashboard (Repo Utama):** [`https://github.com/findi26/portal-belajar-bumi`](https://github.com/findi26/portal-belajar-bumi)
- **Game Petualangan Bumi (Modul Game Terintegrasi):** [`https://github.com/findi26/petualangan-bumi`](https://github.com/findi26/petualangan-bumi)

---

## 🎯 Pemetaan Kurikulum & TPACK

Seluruh fitur dalam aplikasi dirancang selaras dengan matriks **Pemetaan TPACK Materi Struktur Lapisan Bumi**:

| Sub-Topik Kanonik | Tipe Pengetahuan | Media Teknologi | Pendekatan Pedagogi |
| :--- | :--- | :--- | :--- |
| **1. Pengertian dan Susunan Lapisan Bumi** *(Kerak, Mantel, Inti Luar, Inti Dalam)* | Fakta | **Scrapbook Digital** *(Teks singkat & ilustrasi penampang bumi)* | Observasi & tanya jawab interaktif |
| **2. Karakteristik Tiap Lapisan Bumi** *(Ketebalan, suhu, bahan penyusun)* | Konsep | **Poster Gambar Digital Interaktif** & **Game Kuis Interaktif** | Diskusi kelompok & *Game-Based Learning* |
| **3. Pergerakan Material Mantel dan Lempeng Bumi** | Prinsip | **Video Interaktif Lumi** | Observasi video & diskusi sebab-akibat |
| **4. Mengidentifikasi dan Mengurutkan Struktur Bumi** | Prosedural | **Simulasi (Journey to Core) & Simulasi Drag & Drop** | Eksplorasi terbimbing, praktik simulasi, & presentasi hasil |

Keempat label subtopik di atas juga menjadi acuan Bank Soal, CBT, dan rekap guru. Setiap subtopik memiliki target 10 soal `bank_soal` (latihan mandiri) dan 10 soal `cbt` (ujian akhir dengan total 40 soal).

---

## ✨ Fitur Utama Aplikasi

### 1. Landing Page (Publik, Terkunci Autentikasi)
- **Desain Ramah Anak SD:** Antarmuka ceria bertema penjelajah alam dengan ilustrasi menarik, tipografi bulat yang mudah dibaca, dan tombol besar.
- **Sapaan Utama:** Menampilkan banner pembuka *“Halo Selamat Datang di Kelas Digital Petualangan Bawah Tanah Bumi”*.
- **Video Cuplikan (Preview):** Pemutar video cuplikan singkat animasi konveksi mantel bumi dan pergerakan lempeng tektonik.
- **Pratinjau Media Belajar:** Menampilkan cuplikan **Tujuan & Petunjuk Pembelajaran**, **Poster Interaktif**, **Scrapbook Digital**, dan **Simulasi Drag & Drop**.
- **Auth Guard Gatekeeper:** Seluruh tombol dan kartu fitur interaktif di Landing Page terkunci untuk pengunjung anonim; setiap klik akan memunculkan modal ramah anak untuk **Login** atau **Daftar Akun** terlebih dahulu.

### 2. Dashboard Utama Siswa (`/siswa`)
Menu siswa: Scrapbook Digital, Poster Interaktif, Video Pembelajaran, Simulasi, Game Petualangan, Bank Soal, Ujian CBT, Riwayat Nilai, dan Profil. Menu terakhir yang dibuka diingat oleh perangkat.

- **Scrapbook Digital & Poster Interaktif:** Eksplorasi susunan 4 lapisan bumi beserta detail suhu, ketebalan, dan komposisi penyusunnya melalui titik *hotspot* interaktif.
- **Video Pembelajaran Interaktif:** Video interaktif Lumi beserta panduan observasi sebab-akibat pergerakan material mantel dan lempeng bumi, dengan tombol cadangan untuk membuka di tab baru.
- **Simulasi (Journey to Core):** Perjalanan 2D dari kerak bumi hingga inti bumi dan simulasi drag and drop penampang bumi yang dapat dipresentasikan di depan kelas.
- **Game Petualangan Bumi:** Permainan edukasi interaktif dengan 5 level (Drag and Drop, Mengurutkan, Mengelompokkan, Mencocokkan, dan Kuis), soal kuis dinamis dari database, efek suara, dan musik latar bersama.
- **Bank Soal Mandiri:** Empat kartu subtopik kanonik (`Pengertian dan Susunan Lapisan Bumi`, `Karakteristik Tiap Lapisan Bumi`, `Pergerakan Material Mantel dan Lempeng Bumi`, `Mengidentifikasi dan Mengurutkan Struktur Bumi`). Setiap subtopik berisi 10 soal pilihan ganda A sampai D, tanpa timer, dapat diulang, dilengkapi navigasi soal, progres, nilai langsung 0 sampai 100, kunci jawaban, pembahasan, serta riwayat yang tersimpan di `student_scores`.
- **Ujian CBT:** Ujian akhir 40 soal (10 soal per subtopik) yang hanya muncul jika sudah dipublikasikan guru untuk kelas siswa. Dilengkapi timer, navigasi nomor 1 sampai 40 dengan penanda status, simpan otomatis, lanjut setelah refresh, kumpul otomatis saat waktu habis, konfirmasi pengumpulan, jawaban terkunci setelah dikumpulkan, nilai dan status LULUS atau BELUM LULUS sesuai KKM, serta pembahasan yang hanya tampil bila guru mengizinkannya. Penilaian sepenuhnya dilakukan di server melalui RPC Supabase.
- **Riwayat Nilai & Profil:** Riwayat seluruh nilai aktivitas (termasuk CBT), ringkasan capaian, data akun, kelas, dan perubahan nama tampilan.

### 3. Dashboard Utama Guru (`/guru`)
Menu guru: Kelas, Bank Soal, Manajemen Soal CBT, Manajemen Ujian CBT, Hasil Ujian, Rekap Nilai, Soal Game, Kunci Jawaban, Learning Analytics, dan Profil.

- **Pengelolaan Kelas:** Membuat kelas baru, menghasilkan kode unik kelas untuk pendaftaran siswa, memantau anggota kelas, dan membuatkan **akun siswa baru** (nama lengkap, username, kata sandi, kelas, nomor peserta) yang langsung bisa dipakai siswa untuk masuk memakai username.
- **Pengelolaan Bank Soal:** CRUD soal latihan `bank_soal` untuk empat subtopik kanonik, dengan indikator kelengkapan 10 soal per subtopik, serta tombol **Impor Soal (JSON)** untuk menambah banyak soal sekaligus dengan pratinjau validasi sebelum disimpan.
- **Manajemen Soal CBT:** CRUD soal `cbt` (empat pilihan, kunci, pembahasan) beserta indikator kesiapan soal per subtopik, termasuk **Impor Soal (JSON)**. Soal CBT tidak dapat dibaca langsung oleh siswa.
- **Manajemen Ujian CBT:** Membuat dan mengatur ujian (judul, deskripsi, kelas, waktu mulai dan selesai, durasi, batas percobaan, KKM, acak soal dan pilihan, tampilkan pembahasan), memilih soal dengan batas 10 per subtopik, pratinjau, publikasi dengan validasi tepat 40 soal, penutupan ujian, dan penghapusan hanya untuk ujian tanpa percobaan.
- **Hasil Ujian CBT (Analisis Hasil Ujian):** Statistik peserta (total peserta, lulus, belum lulus, rata-rata, median, simpangan baku/std. deviasi, tertinggi, terendah, persentase ketuntasan), histogram distribusi rentang nilai, donut ketuntasan Tuntas/Belum Tuntas, tabel analisis butir soal (persentase benar dan tingkat kesukaran Mudah/Sedang/Sukar), filter ujian/kelas/status, pencarian nama, pengurutan nilai, riwayat percobaan per siswa, detail jawaban, serta ekspor CSV (Excel) dan Excel.
- **Pengelolaan Soal Game:** Mengatur butir soal yang muncul di dalam rintangan game *Petualangan Bumi* secara dinamis.
- **Pengelolaan Kunci Jawaban:** Mengatur jawaban benar (`A/B/C/D`) serta teks penjelasan untuk Bank Soal, Soal CBT, dan Soal Game. Soal CBT yang sudah terpasang pada ujian berstatus Dipublikasikan atau Ditutup terkunci.
- **Rekap Nilai Murid:** Rekapitulasi nilai siswa per kelas untuk **Simulasi**, **Game Petualangan**, **Bank Soal**, dan nilai terbaik **Ujian CBT**, dapat diekspor ke CSV atau Excel.
- **Learning Analytics:** Ringkasan aktivitas belajar siswa, termasuk modul CBT.
- **Profil:** Data akun guru, ringkasan kelas dan soal, serta perubahan nama tampilan.

---

## 🗄️ Struktur Database (Supabase)

Aplikasi menggunakan **Supabase PostgreSQL** yang terhubung dengan **Supabase Auth** dan satu instance `supabaseClient`.

Tabel dasar:

1. **`profiles`**: Menyimpan data pengguna (`id`, `full_name`, `role` [`siswa`/`guru`], `class_id`, dan sejak migrasi 004: `username`, `participant_no`). Perubahan peran dikunci oleh trigger agar tidak dapat dieskalasi dari aplikasi.
2. **`classes`**: Menyimpan daftar kelas guru (`id`, `class_name`, `class_code`, `teacher_id`).
3. **`questions`**: Menyimpan soal terpadu (`id`, `category` [`bank_soal`/`game_kuis`/`cbt`], `sub_topic`, `question_text`, `options`, `correct_answer`, `explanation`, `created_by`). Kategori `bank_soal` dan `cbt` wajib memakai empat subtopik kanonik.
4. **`student_scores`**: Menyimpan nilai dan progres siswa (`id`, `student_id`, `activity_type` [`game_petualangan`/`bank_soal`/`simulasi_drag_drop`/`cbt`], `score`, `max_score`, `details`, `cbt_attempt_id`).
5. **`learning_events`**: Catatan aktivitas belajar untuk Learning Analytics.

Tabel CBT:

6. **`cbt_assessments`**: Ujian CBT milik guru untuk satu kelas (jadwal, durasi, batas percobaan, KKM, pengaturan acak, pembahasan, status Draft/Dipublikasikan/Ditutup).
7. **`cbt_assessment_questions`**: Soal `cbt` yang dipilih untuk setiap ujian.
8. **`cbt_attempts`**: Percobaan siswa (status, waktu mulai, tenggat, nilai, jumlah benar, status kelulusan).
9. **`cbt_answers`**: Jawaban dan tanda ragu-ragu siswa per soal dalam satu percobaan.

### Migrasi Bank Soal, CBT, dan Akun Siswa

Lima berkas migrasi tersedia di `supabase/migrations/` dan harus dijalankan berurutan di Supabase SQL Editor:

1. `202612260001_bank_soal_cbt_schema.sql` (tabel, indeks, trigger, RLS)
2. `202612260002_bank_soal_cbt_rpc.sql` (RPC aman dan trigger integritas publikasi)
3. `202612260003_seed_soal.sql` (80 soal awal: 40 `bank_soal` dan 40 `cbt`, 10 per subtopik untuk setiap kategori)
4. `202612260004_akun_siswa_username.sql` (kolom `profiles.username` dan `profiles.participant_no`, indeks unik username, serta RPC `guru_tambah_siswa`)
5. `202612290005_bank_soal_dokumen_dosen.sql` (20 soal `bank_soal` tambahan dari dokumen Bank Soal Struktur Lapisan Bumi: 4 subbab, 5 soal per subbab; kunci dan pembahasan disusun dari materi IPAS karena dokumen sumber tidak memuat kunci)

Rincian kontrak RPC, kebijakan RLS, dan langkah verifikasi tersedia di [`supabase/README.md`](supabase/README.md). Tanpa menjalankan kelima migrasi tersebut, menu Bank Soal akan kosong, menu Ujian CBT akan menampilkan pesan bahwa fitur belum aktif di database, dan tombol Tambah Akun Siswa Baru akan meminta migrasi 004 dijalankan. Database produksi sudah menjalankan migrasi 001 sampai 005.

Halaman `/login` menampilkan panel **Akun demo siap pakai** berisi satu akun guru (`dairyfindi@gmail.com`) dan satu akun murid (`findiani2606@gmail.com`) dengan tombol masuk sekali klik, khusus untuk presentasi atau dosen/penguji yang ingin mencoba kedua peran tanpa mengetik ulang. Form login manual tetap tersedia.

---

## 🚀 Panduan Instalasi & Penggabungan Repositori

### 1. Clone Repositori Utama
```bash
git clone https://github.com/findi26/portal-belajar-bumi.git
cd portal-belajar-bumi
```

### 2. Integrasi Modul Game (`petualangan-bumi`)
1. Salin folder komponen dan aset dari repositori [`petualangan-bumi`](https://github.com/findi26/petualangan-bumi) ke dalam direktori `src/components/game/` di proyek ini.
2. Pastikan komponen game menerima `props` `userId` dan `supabaseClient` untuk mengambil soal (`category = 'game_kuis'`) dan mengirim skor akhir ke tabel `student_scores`.

### 3. Konfigurasi Environment Variables
Buat file `.env` pada folder root proyek dan tambahkan kredensial proyek Supabase Anda:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

### 4. Instalasi Dependensi & Jalankan Lokal
```bash
npm install
npm run dev
```

---

## 📁 Struktur Direktori Proyek

```text
portal-belajar-bumi/
├── AGENTS.md                       # Panduan aturan pengembangan untuk AI Coding Agent
├── README.md                       # Dokumentasi utama proyek
├── PRD.md                          # Product Requirements Document
├── supabase/
│   ├── README.md                   # Panduan migrasi, RPC, dan RLS
│   ├── schema.sql                  # Skema dasar
│   ├── rls.sql                     # RLS tabel dasar
│   ├── learning_analytics.sql      # Tabel learning analytics
│   └── migrations/
│       ├── 202612260001_bank_soal_cbt_schema.sql
│       ├── 202612260002_bank_soal_cbt_rpc.sql
│       ├── 202612260003_seed_soal.sql
│       ├── 202612260004_akun_siswa_username.sql
│       └── 202612290005_bank_soal_dokumen_dosen.sql
├── src/
│   ├── lib/
│   │   ├── supabaseClient.js       # Konfigurasi koneksi tunggal Supabase
│   │   ├── curriculum.js           # Empat subtopik kanonik dan target jumlah soal
│   │   └── cbt.js                  # Helper tanggal, statistik, ekspor, dan pesan error CBT
│   ├── components/
│   │   ├── AuthGuardModal.jsx      # Pop-up wajib Login/Daftar pada Landing Page
│   │   ├── Modal.jsx               # Modal serbaguna dengan tombol Escape
│   │   ├── ScrapbookViewer.jsx     # Media Scrapbook Digital lapisan bumi
│   │   ├── InteractivePoster.jsx   # Media Poster Gambar Digital Interaktif
│   │   ├── JourneyToCore.jsx       # Perjalanan 2D dari kerak sampai inti bumi
│   │   ├── BankSoal.jsx            # Pintu masuk Bank Soal siswa
│   │   ├── bank-soal/              # Dashboard subtopik dan kuis Bank Soal
│   │   ├── cbt/                    # Persiapan, lembar ujian, hasil, dan daftar CBT siswa
│   │   ├── siswa/                  # Riwayat Nilai dan Profil siswa
│   │   ├── guru/                   # Manajemen soal, manajemen ujian, hasil, profil guru
│   │   └── game/                   # Modul game terintegrasi dari repo petualangan-bumi
│   └── pages/
│       ├── LandingPage.jsx         # Halaman depan publik dengan Auth Guard
│       ├── LoginRegister.jsx       # Autentikasi peran Siswa (Kode Kelas) & Guru
│       ├── siswa/
│       │   └── StudentDashboard.jsx # Ruang belajar siswa dengan 9 menu
│       └── guru/
│           ├── TeacherDashboard.jsx # Panel manajemen guru dengan 10 tab
│           └── AnalitikBelajar.jsx  # Learning Analytics guru
```

---

## 🎓 Identitas Pengembang & Akademik

- **Penyusun:** Ni Putu Tresnya Findiani (NIM: `2411031320`, Kelas TBPP 4)
- **Institusi:** Universitas Pendidikan Ganesha (UNDIKSHA), Singaraja (2026)
- **Mata Kuliah:** Teknologi Baru dalam Pengajaran dan Pembelajaran
- **Dosen Pengampu:**
  - Dr. Kadek Wirahyuni, S.Pd., M.Pd.
  - Dr. Dewa Gede Agus Putra Prabawa, S.Pd., M.Pd.
