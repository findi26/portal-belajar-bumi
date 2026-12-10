# 🌍 Kelas Digital: Petualangan Bawah Tanah Bumi

Platform pembelajaran web interaktif berbasis **Game-Based Learning** dan kerangka kerja **TPACK** (*Technological Pedagogical Content Knowledge*) untuk mata pelajaran **IPAS Kelas V SD (Semester Genap)** dengan topik **Struktur Lapisan Bumi**.

Proyek ini menyatukan dua repositori GitHub menjadi satu ekosistem terpadu menggunakan **Supabase** sebagai backend tunggal:
- **Portal Pembelajaran & Dashboard (Repo Utama):** [`https://github.com/findi26/portal-belajar-bumi`](https://github.com/findi26/portal-belajar-bumi)
- **Game Petualangan Bumi (Modul Game Terintegrasi):** [`https://github.com/findi26/petualangan-bumi`](https://github.com/findi26/petualangan-bumi)

---

## 🎯 Pemetaan Kurikulum & TPACK

Seluruh fitur dalam aplikasi dirancang selaras dengan matriks **Pemetaan TPACK Materi Struktur Lapisan Bumi**:

| Sub-Topik Materi | Tipe Pengetahuan | Media Teknologi | Pendekatan Pedagogi |
| :--- | :--- | :--- | :--- |
| **1. Pengertian & Susunan Lapisan Bumi** *(Kerak, Mantel, Inti Luar, Inti Dalam)* | Fakta | **Scrapbook Digital** *(Teks singkat & ilustrasi penampang bumi)* | Observasi & tanya jawab interaktif |
| **2. Karakteristik Tiap Lapisan Bumi** *(Ketebalan, suhu, bahan penyusun)* | Konsep | **Poster Gambar Digital Interaktif** & **Game Kuis Interaktif** | Diskusi kelompok & *Game-Based Learning* |
| **3. Prinsip Pergerakan Material Mantel & Lempeng Bumi** | Prinsip | **Video Animasi Pembelajaran** | Observasi video & diskusi sebab-akibat |
| **4. Langkah Mengidentifikasi & Mengurutkan Struktur Bumi** | Prosedural | **Simulasi Digital Drag & Drop** | Eksplorasi terbimbing, praktik simulasi, & presentasi hasil |

---

## ✨ Fitur Utama Aplikasi

### 1. Landing Page (Publik — Terkunci Autentikasi)
- **Desain Ramah Anak SD:** Antarmuka ceria bertema penjelajah alam dengan ilustrasi menarik, tipografi bulat yang mudah dibaca, dan tombol besar.
- **Sapaan Utama:** Menampilkan banner pembuka *“Halo Selamat Datang di Kelas Digital Petualangan Bawah Tanah Bumi”*.
- **Video Cuplikan (Preview):** Pemutar video cuplikan singkat animasi konveksi mantel bumi dan pergerakan lempeng tektonik.
- **Pratinjau Media Belajar:** Menampilkan cuplikan **Tujuan & Petunjuk Pembelajaran**, **Poster Interaktif**, **Scrapbook Digital**, dan **Simulasi Drag & Drop**.
- **Auth Guard Gatekeeper:** Seluruh tombol dan kartu fitur interaktif di Landing Page terkunci untuk pengunjung anonim; setiap klik akan memunculkan modal ramah anak untuk **Login** atau **Daftar Akun** terlebih dahulu.

### 2. Dashboard Utama Siswa (`/siswa`)
- **Scrapbook Digital & Poster Interaktif:** Eksplorasi susunan 4 lapisan bumi beserta detail suhu, ketebalan, dan komposisi penyusunnya melalui titik *hotspot* interaktif.
- **Video Animasi Lengkap:** Pemutar video pembelajaran penuh terintegrasi dari Google Drive beserta panduan observasi sebab-akibat pergerakan mantel bumi.
- **Simulasi Penampang Bumi (Drag & Drop):** Siswa menyeret label lapisan ke posisi penampang yang tepat, mengurutkannya dari luar ke dalam, dan membuka **Mode Presentasi Hasil Pengamatan** untuk dipresentasikan di depan kelas.
- **Game Petualangan Bumi:** Permainan edukasi interaktif dengan soal kuis dinamis dari database dan penyimpanan skor otomatis.
- **Bank Soal Evaluasi:** Latihan soal mandiri lengkap dengan skor langsung dan pembahasan kunci jawaban.

### 3. Dashboard Utama Guru (`/guru`)
- **Pengelolaan Kelas:** Membuat kelas baru, menghasilkan kode unik kelas untuk pendaftaran siswa, dan memantau anggota kelas.
- **Pengelolaan Bank Soal:** Menambah, mengubah, dan menghapus soal evaluasi berdasarkan sub-topik TPACK.
- **Pengelolaan Soal Game:** Mengatur butir soal yang muncul di dalam rintangan game *Petualangan Bumi* secara dinamis.
- **Pengelolaan Kunci Jawaban:** Mengatur jawaban benar (`A/B/C/D`) serta teks penjelasan untuk umpan balik belajar siswa.
- **Pengelolaan Hasil Nilai Murid:** Rekapitulasi nilai siswa per kelas untuk aktivitas **Simulasi Drag & Drop**, **Game Petualangan**, dan **Bank Soal** yang dapat diekspor ke CSV/Excel.

---

## 🗄️ Struktur Database (Supabase)

Aplikasi menggunakan 4 tabel utama di **Supabase PostgreSQL** yang terhubung dengan **Supabase Auth**:

1. **`profiles`**: Menyimpan data pengguna (`id`, `full_name`, `role` [`siswa`/`guru`], `class_id`).
2. **`classes`**: Menyimpan daftar kelas guru (`id`, `class_name`, `class_code`, `teacher_id`).
3. **`questions`**: Menyimpan soal terpadu untuk Bank Soal dan Game (`id`, `category` [`bank_soal`/`game_kuis`], `sub_topic`, `question_text`, `options`, `correct_answer`, `explanation`).
4. **`student_scores`**: Menyimpan nilai dan progres siswa (`id`, `student_id`, `activity_type` [`game_petualangan`/`bank_soal`/`simulasi_drag_drop`], `score`, `max_score`, `details`).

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
├── src/
│   ├── lib/
│   │   └── supabaseClient.js       # Konfigurasi koneksi tunggal Supabase
│   ├── components/
│   │   ├── AuthGuardModal.jsx      # Pop-up wajib Login/Daftar pada Landing Page
│   │   ├── ScrapbookViewer.jsx     # Media Scrapbook Digital lapisan bumi
│   │   ├── InteractivePoster.jsx   # Media Poster Gambar Digital Interaktif
│   │   ├── EarthDragDropSim.jsx    # Simulasi Drag & Drop + Mode Presentasi Siswa
│   │   └── game/                   # Modul game terintegrasi dari repo petualangan-bumi
│   └── pages/
│       ├── LandingPage.jsx         # Halaman depan publik dengan Auth Guard
│       ├── LoginRegister.jsx       # Autentikasi peran Siswa (Kode Kelas) & Guru
│       ├── siswa/
│       │   └── StudentDashboard.jsx # Ruang belajar siswa berbasis TPACK
│       └── guru/
│           └── TeacherDashboard.jsx # Panel manajemen kelas, soal, kunci jawaban, & nilai
```

---

## 🎓 Identitas Pengembang & Akademik

- **Penyusun:** Ni Putu Tresnya Findiani (NIM: `2411031320` — Kelas TBPP 4)
- **Institusi:** Universitas Pendidikan Ganesha (UNDIKSHA), Singaraja (2026)
- **Mata Kuliah:** Teknologi Baru dalam Pengajaran dan Pembelajaran
- **Dosen Pengampu:**
  - Dr. Kadek Wirahyuni, S.Pd., M.Pd.
  - Dr. Dewa Gede Agus Putra Prabawa, S.Pd., M.Pd.
