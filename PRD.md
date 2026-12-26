# PRD - Kelas Digital: Petualangan Bawah Tanah Bumi

## 1. Ringkasan Dokumen

| Item | Keterangan |
|---|---|
| Nama produk | Kelas Digital: Petualangan Bawah Tanah Bumi |
| Jenis produk | Platform pembelajaran web interaktif (EdTech) |
| Versi dokumen | 1.1 |
| Tanggal | 26 Desember 2026 |
| Pembaruan 1.1 | Penambahan Bank Soal Mandiri empat subtopik kanonik, Computer Based Test (CBT) 40 soal dengan penilaian server, hasil ujian guru, Riwayat Nilai, dan Profil |
| Penyusun | Ni Putu Tresnya Findiani (NIM 2411031320, Kelas TBPP 4) |
| Repositori utama | https://github.com/findi26/portal-belajar-bumi |
| Repositori modul game | https://github.com/findi26/petualangan-bumi |
| Mata pelajaran | IPAS Kelas V SD (Semester Genap) |
| Topik | Struktur Lapisan Bumi |
| Pendekatan | TPACK (Technological Pedagogical Content Knowledge) dan Game-Based Learning |

Dokumen ini menjadi acuan bersama untuk perancangan, pengembangan, pengujian, dan penilaian keberhasilan produk. Isi PRD ini disusun berdasarkan arah produk pada README repositori dan aturan pengembangan pada AGENTS.md.

---

## 2. Latar Belakang

Materi Struktur Lapisan Bumi pada IPAS Kelas V SD bersifat abstrak karena objeknya tidak dapat diamati secara langsung oleh siswa. Akibatnya, siswa sering kesulitan membayangkan susunan lapisan bumi, perbedaan karakteristik tiap lapisan, serta hubungan antara pergerakan material mantel dan pergerakan lempeng bumi.

Di sisi lain, pembelajaran digital untuk siswa sekolah dasar perlu dirancang dengan tampilan yang ramah anak, alur yang jelas, dan aktivitas yang mendorong keterlibatan aktif. Proyek ini menjawab kebutuhan tersebut dengan menghadirkan satu portal pembelajaran web yang menggabungkan media visual, video, simulasi, permainan, dan evaluasi dalam satu ekosistem yang terhubung ke basis data yang sama.

Produk ini juga menyatukan dua repositori yang sudah ada (portal pembelajaran dan game petualangan) agar pengalaman belajar, pengelolaan soal, dan pencatatan nilai berjalan terpusat.

---

## 3. Rumusan Masalah

1. Siswa membutuhkan media belajar yang membantu memvisualisasikan struktur lapisan bumi secara konkret dan mudah dipahami.
2. Guru membutuhkan satu tempat untuk mengelola kelas, soal, kunci jawaban, dan memantau hasil belajar siswa.
3. Modul game dan portal belajar perlu diintegrasikan agar tidak berdiri sendiri dan tidak memakai sumber data yang terpisah.
4. Akses materi interaktif perlu diatur agar hanya pengguna yang sudah masuk (login) yang dapat menggunakan fitur belajar.

---

## 4. Tujuan Produk

### 4.1 Tujuan Umum
Menyediakan platform pembelajaran web interaktif yang membantu siswa Kelas V SD memahami Struktur Lapisan Bumi secara menyenangkan, terarah, dan selaras dengan kerangka TPACK.

### 4.2 Tujuan Khusus
1. Menyajikan materi Struktur Lapisan Bumi melalui empat media pembelajaran yang dipetakan ke empat sub-topik TPACK.
2. Mendorong pembelajaran aktif melalui simulasi drag and drop, kuis dalam game, dan bank soal evaluasi.
3. Memudahkan guru mengelola kelas, bank soal, soal game, kunci jawaban, dan rekap nilai siswa.
4. Menyimpan progres dan skor siswa secara otomatis ke Supabase.
5. Menjaga pengalaman pengguna yang aman dan tertib melalui autentikasi serta pembatasan akses berdasarkan peran.

---

## 5. Sasaran Pengguna (Persona)

### 5.1 Siswa (Kelas V SD, usia sekitar 10-11 tahun)
- Kebutuhan: belajar dengan tampilan ceria, bahasa sederhana, tombol besar, dan aktivitas interaktif.
- Perilaku: mudah bosan dengan teks panjang, lebih tertarik pada gambar, video, dan permainan.
- Tujuan: memahami susunan lapisan bumi, ciri tiap lapisan, dan urutan lapisan dari luar ke dalam.

### 5.2 Guru IPAS
- Kebutuhan: mengelola materi evaluasi, memantau nilai, dan mengatur kelas dengan mudah.
- Perilaku: membutuhkan ringkasan hasil belajar yang rapi dan bisa diekspor.
- Tujuan: menyiapkan pembelajaran, memberi latihan, dan mengevaluasi pemahaman siswa.

### 5.3 Pengunjung Umum (Belum Login)
- Kebutuhan: melihat gambaran isi platform sebelum mendaftar atau masuk.
- Batasan: hanya bisa melihat pratinjau; fitur interaktif terkunci dan diarahkan untuk login/daftar.

---

## 6. Ruang Lingkup Produk

### 6.1 Termasuk (In Scope)
- Landing page publik dengan pratinjau materi dan gatekeeper autentikasi.
- Autentikasi pengguna (daftar/masuk) dengan peran siswa dan guru.
- Dashboard siswa: scrapbook digital, poster interaktif, video pembelajaran, Misi Inti Bumi (perjalanan 2D dan simulasi drag and drop), game petualangan, Bank Soal Mandiri, Ujian CBT, Riwayat Nilai, dan Profil.
- Dashboard guru: kelas, Bank Soal, Manajemen Soal CBT, Manajemen Ujian CBT, Hasil Ujian, Rekap Nilai, Soal Game, Kunci Jawaban, Learning Analytics, dan Profil.
- Bank Soal Mandiri: 4 subtopik kanonik, 10 soal pilihan ganda per subtopik, tanpa timer, dapat diulang, nilai langsung 0-100, kunci dan pembahasan.
- Computer Based Test (CBT): ujian akhir 40 soal (10 per subtopik) yang dipublikasikan guru, dengan timer, simpan otomatis, lanjut setelah refresh, kumpul otomatis, penilaian server, KKM, dan pembahasan opsional.
- Integrasi modul game dari repositori `petualangan-bumi` ke repositori utama.
- Penyimpanan data terpusat di Supabase (Auth + PostgreSQL).
- Pencatatan skor siswa untuk simulasi, game, Bank Soal, dan CBT.
- Ekspor rekap nilai dan hasil ujian ke CSV dan Excel.

### 6.2 Tidak Termasuk (Out of Scope) untuk Versi Awal
- Aplikasi mobile native (Android/iOS).
- Mode belajar luring (offline) penuh.
- Fitur chat langsung antara guru dan siswa.
- Sistem pembayaran atau langganan.
- Multi-mata pelajaran di luar topik Struktur Lapisan Bumi.
- Integrasi LMS eksternal (misalnya Google Classroom) pada versi awal.

---

## 7. Pemetaan Kurikulum dan TPACK

Seluruh fitur belajar wajib selaras dengan pemetaan berikut:

Empat subtopik kanonik berikut dipakai konsisten di materi, `questions.sub_topic`, kartu Bank Soal, ujian CBT, dan laporan guru:

| Sub-Topik Kanonik | Tipe Pengetahuan | Media Teknologi | Pendekatan Pedagogi | Implementasi di Produk |
|---|---|---|---|---|
| 1. Pengertian dan Susunan Lapisan Bumi (Kerak, Mantel, Inti Luar, Inti Dalam) | Fakta | Scrapbook Digital (teks singkat dan ilustrasi penampang bumi) | Observasi dan tanya jawab interaktif | Modul Scrapbook Digital di dashboard siswa |
| 2. Karakteristik Tiap Lapisan Bumi (ketebalan, suhu, bahan penyusun) | Konsep | Poster Gambar Digital Interaktif dan Game Kuis Interaktif | Diskusi kelompok dan Game-Based Learning | Poster Interaktif + Game Petualangan Bumi |
| 3. Pergerakan Material Mantel dan Lempeng Bumi | Prinsip | Video Interaktif Lumi | Observasi video dan diskusi sebab-akibat | Video pembelajaran interaktif dengan panduan observasi |
| 4. Mengidentifikasi dan Mengurutkan Struktur Bumi | Prosedural | Misi Inti Bumi (Journey to Core) dan Simulasi Digital Drag and Drop | Eksplorasi terbimbing, praktik simulasi, presentasi hasil | Perjalanan 2D ke inti bumi + simulasi drag and drop + Mode Presentasi Hasil Pengamatan |

Setiap subtopik memiliki 10 soal latihan `bank_soal` dan 10 soal ujian `cbt`.

---

## 8. Peran, Hak Akses, dan Alur Akses

### 8.1 Matriks Hak Akses

| Fitur | Pengunjung (belum login) | Siswa | Guru |
|---|---:|---:|---:|
| Lihat landing page (pratinjau statis) | Ya | Ya | Ya |
| Klik fitur interaktif di landing page | Tidak (muncul modal ajakan login/daftar) | Ya | Ya |
| Akses dashboard siswa (`/siswa/*`) | Tidak | Ya | Tidak |
| Akses dashboard guru (`/guru/*`) | Tidak | Tidak | Ya |
| Kelola kelas/soal/kunci jawaban | Tidak | Tidak | Ya |
| Mengerjakan simulasi/game/bank soal | Tidak | Ya | Tidak |
| Mengerjakan Ujian CBT | Tidak | Ya (hanya ujian kelasnya yang Dipublikasikan dan dalam jendela waktu) | Tidak |
| Membaca kunci jawaban soal `cbt` | Tidak | Tidak (hanya melalui RPC hasil bila pembahasan diizinkan) | Ya (pemilik ujian) |
| Mengelola ujian CBT, mempublikasikan, menutup, menghapus | Tidak | Tidak | Ya (hanya ujian miliknya) |
| Melihat hasil dan riwayat CBT | Tidak | Terbatas (milik sendiri) | Ya (ujian miliknya) |
| Melihat rekap nilai | Tidak | Terbatas (milik sendiri) | Ya (per kelas) |

### 8.2 Aturan Autentikasi (Gatekeeper)
- Semua tombol, kartu materi, pemutar media, dan elemen interaktif di landing page wajib memeriksa sesi login.
- Jika `session === null`, aksi default dicegah dan `AuthGuardModal` ditampilkan.
- Rute `/siswa/*` dan `/guru/*` wajib dilindungi pengecekan autentikasi dan pengecekan `role` pada tabel `profiles`.
- Pengguna dengan peran yang tidak sesuai tidak boleh mengakses dashboard peran lain.

---

## 9. Kebutuhan Fungsional

### 9.1 Landing Page (`/`)
1. Menampilkan sapaan utama: "Halo Selamat Datang di Kelas Digital Petualangan Bawah Tanah Bumi".
2. Menampilkan bagian Tujuan dan Petunjuk Pembelajaran.
3. Menampilkan video cuplikan (`spoiler-bumi.mp4`) sebagai pratinjau yang berjalan otomatis tanpa suara (autoplay muted) saat halaman dibuka.
4. Menampilkan pratinjau 3 media utama: Poster Interaktif, Scrapbook Digital, Simulasi Drag and Drop.
5. Menampilkan tombol masuk/daftar.
6. Menerapkan gatekeeper: setiap klik fitur interaktif oleh pengguna anonim memunculkan `AuthGuardModal` dengan pilihan Login atau Daftar Akun.
7. Navigasi jelas ke bagian video, materi, dan bank soal/pratinjau.

### 9.2 Autentikasi dan Pendaftaran
1. Pengguna dapat mendaftar dan masuk menggunakan Supabase Auth.
2. Saat pendaftaran, pengguna memilih peran: siswa atau guru.
3. Siswa mendaftar dengan memasukkan kode kelas (`class_code`) yang valid.
4. Guru dapat membuat akun dan kemudian membuat kelas.
5. Data profil tersimpan di tabel `profiles` (nama lengkap, peran, class_id).
6. Setelah login, pengguna diarahkan ke dashboard sesuai peran.

### 9.3 Dashboard Siswa (`/siswa`)
1. **Scrapbook Digital**: menampilkan 4 lapisan bumi (Kerak, Mantel, Inti Luar, Inti Dalam) dengan teks singkat dan ilustrasi.
2. **Poster Interaktif**: menampilkan penampang bumi dengan hotspot yang berisi ketebalan, suhu, dan bahan penyusun tiap lapisan.
3. **Video Pembelajaran Interaktif**: menampilkan embed video interaktif Lumi (`https://app.lumi.education/api/v1/run/AqqJvd/embed?type=run`) beserta panduan pertanyaan observasi tentang hubungan pergerakan material mantel dengan pergerakan lempeng bumi dan tautan cadangan ke tab baru.
4. **Simulasi Drag and Drop Penampang Bumi**:
   - Siswa menyeret label lapisan ke posisi yang benar.
   - Siswa dapat mengurutkan lapisan dari luar ke dalam.
   - Mendukung interaksi sentuh (touch/pointer events).
   - Tersedia tombol "Mode Presentasi Hasil Pengamatan" yang menampilkan ringkasan susunan dan catatan pengamatan.
   - Skor/hasil tersimpan ke `student_scores` dengan `activity_type = 'simulasi_drag_drop'`.
5. **Game Petualangan Bumi**:
   - Memuat komponen game dari modul terintegrasi.
   - Mengambil soal dari tabel `questions` dengan `category = 'game_kuis'`.
   - Menerima `userId` dan `supabaseClient` sebagai props.
   - Menyimpan skor akhir ke `student_scores` dengan `activity_type = 'game_petualangan'`.
6. **Bank Soal Mandiri** (menu Bank Soal):
   - Menampilkan 4 kartu subtopik kanonik berisi jumlah soal, status latihan, nilai terakhir, dan nilai terbaik.
   - Setiap subtopik berisi 10 soal pilihan ganda A-D dari tabel `questions` dengan `category = 'bank_soal'`, tanpa timer, dapat diulang, dilengkapi navigasi soal dan progres.
   - Setelah dikumpulkan, tampil nilai langsung 0-100, kunci jawaban, dan pembahasan setiap soal.
   - Riwayat disimpan ke `student_scores` dengan `activity_type = 'bank_soal'` dan `details.subtopic` berisi label subtopik kanonik.
7. **Ujian CBT** (menu Ujian CBT):
   - Merupakan tahap evaluasi akhir setelah Bank Soal. Hanya ujian berstatus Dipublikasikan untuk kelas siswa yang tampil dan dapat dimulai.
   - Berisi 40 soal (10 per subtopik) dengan timer sesuai durasi ujian. Nomor 1-40 memiliki penanda: abu-abu belum dijawab, biru sudah dijawab, kuning ditandai ragu-ragu, dan penanda khusus soal aktif.
   - Jawaban tersimpan otomatis, dapat dilanjutkan setelah refresh, dikumpulkan otomatis saat waktu habis, dan memerlukan konfirmasi sebelum dikumpulkan manual.
   - Setelah dikumpulkan, jawaban tidak dapat diubah. Nilai dan status LULUS atau BELUM LULUS mengikuti KKM. Pembahasan hanya ditampilkan jika guru mengaktifkan `show_explanation`.
8. **Riwayat Nilai** (menu Riwayat Nilai): menampilkan seluruh nilai dari `student_scores` (Misi Inti Bumi, Game Petualangan, Bank Soal, dan CBT) dengan ringkasan dan filter.
9. **Profil** (menu Profil): menampilkan data akun dan kelas serta memungkinkan perubahan nama tampilan. Peran dikunci di database.

### 9.4 Dashboard Guru (`/guru`)
1. **Kelas**: membuat kelas baru, menghasilkan `class_code` unik (6 karakter alfanumerik), melihat daftar siswa per kelas.
2. **Bank Soal**: CRUD soal `category = 'bank_soal'` dengan subtopik kanonik, empat pilihan, kunci, pembahasan, serta indikator kelengkapan 10 soal per subtopik.
3. **Manajemen Soal CBT**: CRUD soal `category = 'cbt'` dengan indikator kelengkapan 10 soal per subtopik.
4. **Manajemen Ujian CBT**:
   - Mengelola judul, deskripsi, kelas, waktu mulai dan selesai, durasi, batas percobaan, KKM, pengaturan acak soal dan pilihan, serta tampilkan pembahasan.
   - Memilih soal dengan batas 10 per subtopik dan total 40 soal, menyediakan tombol pilih otomatis 10 per subtopik dan pratinjau soal.
   - Status Draft, Dipublikasikan, dan Ditutup. Publikasi wajib lolos validasi: tepat 40 soal `cbt`, 10 dari setiap subtopik, empat pilihan lengkap, dan satu kunci valid. Jika gagal, sistem menampilkan daftar kesalahan yang jelas dan ujian tetap Draft.
   - Ujian yang sudah Dipublikasikan terkunci (hanya boleh ditutup, dipratinjau, atau dilihat hasilnya). Ujian hanya dapat dihapus jika belum memiliki percobaan siswa.
5. **Hasil Ujian**:
   - Statistik total peserta, jumlah lulus, jumlah belum lulus, rata-rata, tertinggi, terendah, dan persentase ketuntasan, serta grafik distribusi nilai.
   - Filter ujian, kelas, status, dan pencarian nama siswa, dengan pengurutan nilai.
   - Tabel berisi No, Nama Siswa, Kelas, Nilai, KKM, Status, dan Tanggal, dilengkapi riwayat seluruh percobaan per siswa dan detail jawaban melalui `cbt_get_result`.
   - Ekspor CSV dan Excel.
6. **Rekap Nilai**: menampilkan rekap nilai Misi Inti Bumi, Game Petualangan, Bank Soal, dan nilai terbaik Ujian CBT per kelas, dapat difilter berdasarkan `class_id`, serta diekspor ke CSV dan Excel.
7. **Soal Game**: CRUD soal dengan `category = 'game_kuis'`.
8. **Kunci Jawaban**: memperbarui `correct_answer` (A/B/C/D) dan `explanation` untuk Bank Soal, Soal CBT, dan Soal Game. Soal CBT yang terpasang pada ujian non-Draft ditolak oleh database dengan pesan yang jelas.
9. **Learning Analytics**: ringkasan aktivitas belajar siswa, termasuk modul CBT.
10. **Profil**: data akun guru, ringkasan kelas dan soal, serta perubahan nama tampilan.

### 9.5 Pengelolaan Data Soal
1. Setiap soal memiliki sub-topik yang jelas. Untuk `bank_soal` dan `cbt`, subtopik wajib salah satu dari empat label kanonik dan dijaga trigger database.
2. Opsi jawaban disimpan dalam format JSONB (`A`, `B`, `C`, `D`).
3. Soal tidak boleh di-hardcode di kode; semua soal diambil dari Supabase, termasuk 80 soal seed hasil migrasi SQL.
4. Perubahan soal oleh guru langsung berdampak ke game/bank soal yang membaca data dari database. Soal CBT yang sudah terpasang di ujian non-Draft terkunci.
5. Kategori soal: `bank_soal` untuk latihan mandiri, `game_kuis` untuk game, `cbt` untuk ujian akhir. Kategori `cbt` tidak dapat dibaca langsung oleh siswa melalui RLS.

---

## 10. Kebutuhan Non-Fungsional

### 10.1 Usability (Kemudahan Pakai)
- Antarmuka ramah anak SD: warna ceria, ilustratif, kontras tinggi.
- Tipografi menggunakan font bulat (Fredoka/Nunito) dan ukuran mudah dibaca.
- Tombol besar, jarak antar elemen nyaman, bahasa Indonesia yang hangat dan memotivasi.
- Navigasi sederhana dan konsisten.

### 10.2 Aksesibilitas
- Kontras teks dan tombol memadai.
- Ikon diberi label teks yang jelas.
- Target sentuh cukup besar untuk penggunaan di tablet/layar sentuh.

### 10.3 Performa
- Halaman utama dapat dimuat dengan cepat pada koneksi sekolah yang umum.
- Aset gambar/video dioptimasi (kompresi wajar, lazy loading bila perlu).
- Kueri Supabase dibatasi sesuai kebutuhan tampilan.

### 10.4 Keamanan dan Privasi
- Hanya satu koneksi Supabase (`supabaseClient`) yang dipakai.
- Kunci yang disimpan di frontend hanya `VITE_SUPABASE_ANON_KEY`. `service_role` tidak boleh ada di frontend maupun berkas `.env` Vite.
- Akses data dibatasi dengan kebijakan Row Level Security (RLS) di Supabase sesuai peran.
- Rute dashboard dilindungi pengecekan sesi dan peran.
- Data siswa (nama, nilai) hanya dapat diakses oleh pihak yang berhak (guru kelas terkait dan siswa pemilik data).
- Penilaian CBT, validasi kepemilikan percobaan, keanggotaan kelas, status publikasi, jendela waktu, batas percobaan, dan kelulusan KKM dilakukan di database melalui fungsi RPC `security definer` yang membaca `auth.uid()`, bukan hanya di JavaScript klien.
- Soal kategori `cbt` tidak dapat dibaca langsung oleh siswa melalui RLS. RPC percobaan ujian tidak pernah mengirim `correct_answer` atau `explanation` ke browser siswa selama ujian berlangsung.
- Pembahasan hasil CBT hanya dikirim melalui `cbt_get_result` bila guru mengaktifkan `show_explanation` atau pemanggil adalah guru pemilik ujian.
- Nilai CBT di `student_scores` hanya disisipkan oleh fungsi finalisasi database dengan `cbt_attempt_id` unik. Siswa tidak dapat menyisipkan baris `activity_type = 'cbt'` secara langsung.
- Perubahan `profiles.role` oleh pengguna terautentikasi ditolak trigger database untuk mencegah eskalasi peran.
- Soal CBT yang terpasang pada ujian berstatus Dipublikasikan atau Ditutup terkunci di database, termasuk melalui halaman Kunci Jawaban.

### 10.5 Kompatibilitas
- Berjalan baik di browser modern (Chrome, Edge, Firefox).
- Responsif untuk laptop, tablet, dan ponsel.
- Simulasi drag and drop wajib mendukung pointer/touch events.

### 10.6 Keandalan
- Setiap kueri Supabase menangani kondisi `loading`, `error`, dan `empty state` dengan pesan ramah dalam Bahasa Indonesia.
- Penyimpanan skor memberikan umpan balik sukses/gagal yang jelas.

---

## 11. Arsitektur Teknis

### 11.1 Pendekatan Arsitektur
- Frontend: aplikasi web (Vite + React) dengan komponen modular.
- Backend: Supabase (Auth, PostgreSQL, API).
- Integrasi: modul game dari `petualangan-bumi` disalin ke `src/components/game/` pada repo utama.
- Strategi: satu codebase, satu instance Supabase.

### 11.2 Struktur Direktori Target

```text
portal-belajar-bumi/
├── AGENTS.md
├── README.md
├── PRD.md
├── .env
├── supabase/
│   ├── README.md
│   ├── schema.sql
│   ├── rls.sql
│   ├── learning_analytics.sql
│   └── migrations/
│       ├── 202612260001_bank_soal_cbt_schema.sql
│       ├── 202612260002_bank_soal_cbt_rpc.sql
│       └── 202612260003_seed_soal.sql
├── src/
│   ├── lib/
│   │   ├── supabaseClient.js
│   │   ├── curriculum.js
│   │   ├── cbt.js
│   │   ├── analytics.js
│   │   └── sound.js
│   ├── components/
│   │   ├── AuthGuardModal.jsx
│   │   ├── Modal.jsx
│   │   ├── ScrapbookViewer.jsx
│   │   ├── InteractivePoster.jsx
│   │   ├── JourneyToCore.jsx
│   │   ├── BankSoal.jsx
│   │   ├── bank-soal/
│   │   ├── cbt/
│   │   ├── siswa/
│   │   ├── guru/
│   │   └── game/                  # modul dari repo petualangan-bumi
│   └── pages/
│       ├── LandingPage.jsx
│       ├── LoginRegister.jsx
│       ├── siswa/
│       │   └── StudentDashboard.jsx
│       └── guru/
│           ├── TeacherDashboard.jsx
│           └── AnalitikBelajar.jsx
```

Catatan: repositori telah bermigrasi ke aplikasi React/Vite dengan Supabase Auth. Skema dasar berada di `schema.sql`, `rls.sql`, dan `learning_analytics.sql`, sedangkan fitur Bank Soal dan CBT ditambahkan melalui tiga migrasi berurutan di `supabase/migrations/`.

### 11.3 Variabel Lingkungan

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

---

## 12. Model Data (Supabase)

### 12.1 Tabel `profiles`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK, FK auth.users.id) | Identitas pengguna |
| full_name | TEXT | Nama lengkap |
| role | TEXT | `siswa` atau `guru` |
| class_id | UUID (FK classes.id, nullable) | Kelas siswa; guru boleh kosong |
| created_at | TIMESTAMPTZ | Waktu pembuatan |

### 12.2 Tabel `classes`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | Identitas kelas |
| class_name | TEXT | Nama kelas, contoh "Kelas V-A" |
| class_code | TEXT (UNIQUE) | Kode masuk siswa (6 karakter alfanumerik) |
| teacher_id | UUID (FK profiles.id) | Guru pemilik kelas |
| created_at | TIMESTAMPTZ | Waktu pembuatan |

### 12.3 Tabel `questions`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | Identitas soal |
| category | TEXT | `bank_soal`, `game_kuis`, atau `cbt` |
| sub_topic | TEXT | Sub-topik TPACK. Untuk `bank_soal` dan `cbt` wajib salah satu dari empat subtopik kanonik |
| question_text | TEXT | Teks pertanyaan |
| options | JSONB | `{"A":"...","B":"...","C":"...","D":"..."}` |
| correct_answer | TEXT | `A`/`B`/`C`/`D` |
| explanation | TEXT | Pembahasan jawaban |
| created_by | UUID (FK profiles.id, nullable) | Guru pembuat soal; boleh kosong untuk soal seed |

Subtopik kanonik yang dijaga trigger `questions_validate_subtopic`:
1. `Pengertian dan Susunan Lapisan Bumi`
2. `Karakteristik Tiap Lapisan Bumi`
3. `Pergerakan Material Mantel dan Lempeng Bumi`
4. `Mengidentifikasi dan Mengurutkan Struktur Bumi`

Migrasi 001 menormalisasi label lama (`Susunan Lapisan Bumi`, `Karakteristik Lapisan`, `Pergerakan Mantel & Lempeng`) ke label kanonik. Soal `game_kuis` tidak dibatasi label kanonik agar permainan tetap berjalan.

### 12.4 Tabel `student_scores`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | Identitas skor |
| student_id | UUID (FK profiles.id) | Siswa pemilik skor |
| activity_type | TEXT | `game_petualangan` / `bank_soal` / `simulasi_drag_drop` / `cbt` |
| score | INTEGER | Skor yang diperoleh (0-100 untuk Bank Soal dan CBT) |
| max_score | INTEGER | Skor maksimum (100) |
| details | JSONB | Detail jawaban/urutan lapisan/catatan; untuk CBT berisi `assessment_id`, `title`, `kkm`, `correct_count`, `total_questions`, `passed`, `attempt_number`, `auto_submitted` |
| completed_at | TIMESTAMPTZ | Waktu selesai |
| cbt_attempt_id | UUID (UNIQUE, FK cbt_attempts.id) | Pengait idempoten nilai CBT; hanya diisi oleh RPC finalisasi |

### 12.5 Tabel `cbt_assessments`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | Identitas ujian |
| teacher_id | UUID (FK profiles.id) | Guru pemilik ujian |
| class_id | UUID (FK classes.id) | Kelas sasaran |
| title | TEXT | Judul ujian |
| description | TEXT | Deskripsi ujian |
| start_at | TIMESTAMPTZ | Waktu mulai ujian |
| end_at | TIMESTAMPTZ | Waktu selesai ujian |
| duration_minutes | INTEGER | Durasi pengerjaan (5 sampai 300 menit) |
| max_attempts | INTEGER | Batas percobaan (1 sampai 10) |
| kkm | INTEGER | Kriteria Ketuntasan Minimal (0 sampai 100) |
| shuffle_questions | BOOLEAN | Acak urutan soal |
| shuffle_options | BOOLEAN | Acak urutan pilihan |
| show_explanation | BOOLEAN | Izinkan siswa melihat pembahasan setelah selesai |
| status | TEXT | `draft` / `published` / `closed` |
| published_at, closed_at | TIMESTAMPTZ | Waktu publikasi dan penutupan |
| created_at, updated_at | TIMESTAMPTZ | Waktu pembuatan dan pembaruan |

### 12.6 Tabel `cbt_assessment_questions`
| Kolom | Tipe | Keterangan |
|---|---|---|
| assessment_id | UUID (FK cbt_assessments.id, on delete cascade) | Ujian pemilik relasi |
| question_id | UUID (FK questions.id) | Soal kategori `cbt` yang dipilih |
| position | INTEGER | Urutan soal pada ujian |
| created_at | TIMESTAMPTZ | Waktu relasi dibuat |

Relasi hanya boleh diubah ketika ujian berstatus `draft`, dan `question_id` wajib berkategori `cbt` (trigger `cbt_assessment_questions_guard`).

### 12.7 Tabel `cbt_attempts`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | Identitas percobaan |
| assessment_id | UUID (FK cbt_assessments.id) | Ujian yang dikerjakan |
| student_id | UUID (FK profiles.id) | Siswa pengerja |
| class_id | UUID (FK classes.id) | Kelas siswa saat memulai |
| attempt_number | INTEGER | Nomor percobaan siswa pada ujian tersebut |
| status | TEXT | `in_progress` / `submitted` |
| started_at | TIMESTAMPTZ | Waktu mulai |
| expires_at | TIMESTAMPTZ | Batas waktu berdasarkan durasi |
| submitted_at | TIMESTAMPTZ | Waktu pengumpulan |
| last_saved_at | TIMESTAMPTZ | Waktu simpan otomatis terakhir |
| score | INTEGER | Nilai akhir 0-100 hasil hitung server |
| correct_count | INTEGER | Jumlah jawaban benar |
| total_questions | INTEGER | Jumlah soal dalam percobaan |
| passed | BOOLEAN | Status LULUS atau BELUM LULUS berdasarkan KKM |
| question_order | JSONB | Urutan ID soal yang ditampilkan |
| option_orders | JSONB | Urutan pilihan per soal bila diacak |
| created_at | TIMESTAMPTZ | Waktu pembuatan |

### 12.8 Tabel `cbt_answers`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | Identitas jawaban |
| attempt_id | UUID (FK cbt_attempts.id, on delete cascade) | Percobaan terkait |
| question_id | UUID (FK questions.id) | Soal yang dijawab |
| selected_answer | TEXT (nullable) | `A`/`B`/`C`/`D` atau kosong |
| is_correct | BOOLEAN | Diisi saat finalisasi server |
| is_flagged | BOOLEAN | Tanda ragu-ragu siswa |
| answered_at, updated_at | TIMESTAMPTZ | Waktu menjawab dan pembaruan |

### 12.9 Tabel `learning_events`
Tabel pendukung Learning Analytics (`learning_analytics.sql`): mencatat `student_id`, `class_id`, `resource` (termasuk `cbt`), `action`, `duration_seconds`, `metadata`, dan `created_at`. Akses dibatasi RLS: siswa menyisipkan dan membaca catatannya sendiri, guru membaca catatan siswa di kelasnya.

### 12.10 RPC dan Penjaga Database
Fungsi RPC publik (hanya untuk `authenticated`) pada migrasi 002:

| RPC | Pemanggil | Kegunaan |
|---|---|---|
| `cbt_start_attempt(p_assessment_id)` | Siswa | Memulai atau melanjutkan percobaan; memvalidasi publikasi, kelas, jendela waktu, dan batas percobaan |
| `cbt_get_attempt(p_attempt_id)` | Siswa | Memuat ulang percobaan (resume setelah refresh); percobaan `submitted` mengembalikan `questions: []` |
| `cbt_save_answer(p_attempt_id, p_question_id, p_selected_answer, p_is_flagged)` | Siswa | Simpan otomatis jawaban dan tanda ragu-ragu; menolak jika `expired` atau `locked` |
| `cbt_submit_attempt(p_attempt_id)` | Siswa | Finalisasi dan penilaian server, menulis `student_scores` secara idempoten |
| `cbt_get_result(p_attempt_id)` | Siswa/Guru pemilik | Hasil percobaan; `review` hanya bila `show_explanation` aktif atau guru pemilik |
| `cbt_validate_assessment(p_assessment_id)` | Guru pemilik | Validasi syarat publikasi 40 soal dan 10 per subtopik |
| `cbt_publish_assessment(p_assessment_id)` | Guru pemilik | Validasi lalu ubah Draft menjadi Dipublikasikan |
| `cbt_close_assessment(p_assessment_id)` | Guru pemilik | Tutup ujian dan selesaikan percobaan yang masih berjalan |
| `cbt_delete_assessment(p_assessment_id)` | Guru pemilik | Hapus ujian hanya bila belum ada percobaan |
| `cbt_teacher_results(p_assessment_id)` | Guru pemilik | Daftar percobaan siswa untuk ujian miliknya |

Fungsi internal `_cbt_finalize_attempt`, `_cbt_result_payload`, dan `_cbt_attempt_payload` dicabut hak eksekusinya dari `public`, `anon`, dan `authenticated`.

Trigger penjaga integritas:
- `guard_cbt_assessment_changes` (`cbt_assessments_guard_changes`): tolak publikasi bila komposisi soal tidak tepat 40 dengan 10 per subtopik, tolak membuka kembali ujian `closed`, dan kunci konfigurasi ujian non-Draft.
- `guard_cbt_assessment_questions` (`cbt_assessment_questions_guard`): relasi soal hanya boleh berubah saat ujian Draft dan hanya untuk soal `cbt`.
- `guard_question_changes_for_cbt` (`questions_guard_cbt_published`): soal yang terpasang di ujian non-Draft tidak dapat diubah atau dihapus.
- `guard_profile_role` (`profiles_guard_role`): pengguna terautentikasi tidak dapat mengubah `profiles.role`.

Urutan penerapan migrasi: `202612260001_bank_soal_cbt_schema.sql` -> `202612260002_bank_soal_cbt_rpc.sql` -> `202612260003_seed_soal.sql`. Rincian lengkap ada di `supabase/README.md`.

---

## 13. Alur Pengguna (User Flow)

### 13.1 Pengunjung
1. Membuka landing page.
2. Melihat sapaan, tujuan, video cuplikan, dan pratinjau media.
3. Mengklik tombol/materi interaktif.
4. Sistem menampilkan `AuthGuardModal` dan mengarahkan ke Login/Daftar.

### 13.2 Siswa
1. Mendaftar/masuk dengan peran siswa dan kode kelas.
2. Masuk ke dashboard siswa dan memilih menu belajar: Scrapbook, Poster Interaktif, Video Pembelajaran Lumi, Misi Inti Bumi, atau Game Petualangan.
3. Membuka **Bank Soal**, memilih salah satu dari empat subtopik kanonik, mengerjakan 10 soal tanpa timer, lalu mengumpulkan.
4. Sistem menampilkan nilai langsung 0-100, kunci, dan pembahasan, lalu menyimpan riwayat ke `student_scores` dengan `activity_type = 'bank_soal'`. Siswa dapat mengulang latihan.
5. Setelah merasa siap, siswa membuka **Ujian CBT**. Hanya ujian kelasnya yang berstatus Dipublikasikan dan masih dalam jendela waktu yang dapat dimulai.
6. Siswa membaca info ujian, memulai percobaan, menjawab 40 soal dengan navigasi nomor dan tanda ragu-ragu. Setiap perubahan jawaban tersimpan otomatis melalui `cbt_save_answer`.
7. Bila halaman dimuat ulang, siswa melanjutkan percobaan yang sama melalui `cbt_get_attempt` atau penanda percobaan aktif di perangkat.
8. Siswa mengumpulkan jawaban dengan konfirmasi, atau sistem mengumpulkan otomatis saat waktu habis. Jawaban langsung terkunci.
9. Sistem menampilkan nilai, status LULUS atau BELUM LULUS sesuai KKM, dan pembahasan bila guru mengizinkannya. Nilai tersimpan di `student_scores` dengan `activity_type = 'cbt'`.
10. Siswa dapat memantau seluruh nilainya di menu **Riwayat Nilai** dan mengubah nama tampilan di menu **Profil**.

### 13.3 Guru
1. Mendaftar/masuk dengan peran guru.
2. Membuat kelas dan membagikan `class_code`.
3. Mengelola Bank Soal (`category = 'bank_soal'`) dan Manajemen Soal CBT (`category = 'cbt'`), memantau indikator kelengkapan 10 soal per subtopik.
4. Membuka **Manajemen Ujian CBT**, membuat ujian untuk satu kelas, mengatur jadwal, durasi, batas percobaan, KKM, acakan soal/pilihan, dan opsi tampilkan pembahasan.
5. Memilih soal dengan batas 10 per subtopik dan 40 total, memeriksa pratinjau, lalu menyimpan Draft atau mempublikasikan. Publikasi gagal dengan daftar kesalahan yang jelas bila syarat 40 soal belum terpenuhi.
6. Ujian yang sudah Dipublikasikan terkunci dan hanya dapat ditutup, dipratinjau, atau dilihat hasilnya. Ujian hanya dapat dihapus jika belum pernah dikerjakan siswa.
7. Membuka **Hasil Ujian** untuk memantau statistik peserta, grafik distribusi nilai, riwayat percobaan per siswa, detail jawaban, serta mengekspor hasil ke CSV atau Excel.
8. Memantau **Rekap Nilai** per kelas (termasuk nilai terbaik CBT) dan **Learning Analytics**.
9. Mengelola Soal Game dan Kunci Jawaban. Perubahan kunci pada soal CBT yang terpasang di ujian non-Draft ditolak database dengan pesan yang jelas.

---

## 14. Konten dan Aset

| Aset | Sumber/Lokasi | Penggunaan |
|---|---|---|
| Video cuplikan | `assets/video/spoiler-bumi.mp4` | Preview di landing page, autoplay muted |
| Video pembelajaran lengkap | Video interaktif Lumi (`https://app.lumi.education/run/AqqJvd`) | Materi prinsip pergerakan mantel |
| Ilustrasi lapisan bumi | Aset internal proyek | Scrapbook dan poster interaktif |
| Soal Bank Soal, CBT, dan Game | Tabel `questions` di Supabase | Latihan mandiri, ujian akhir, dan kuis game |
| Seed soal awal | `supabase/migrations/202612260003_seed_soal.sql` | 80 soal (40 `bank_soal` + 40 `cbt`, 10 per subtopik) via SQL, bukan hardcode frontend |
| Komponen game | Repo `petualangan-bumi` | Modul game di dashboard siswa |

Catatan aset: pastikan ilustrasi dan teks ramah anak, akurat secara materi IPAS, dan memiliki hak pakai yang jelas. Soal seed disusun untuk IPAS Kelas V dengan tingkat kesulitan bervariasi, empat pilihan A sampai D, satu kunci jawaban, dan pembahasan yang informatif.

---

## 15. Kriteria Penerimaan (Acceptance Criteria)

1. Pengunjung yang belum login tidak dapat menjalankan fitur interaktif di landing page dan selalu melihat modal ajakan login/daftar.
2. Pengguna dapat mendaftar/masuk sebagai siswa atau guru dan diarahkan ke dashboard yang sesuai.
3. Siswa dengan kode kelas valid berhasil terhubung ke kelas yang benar.
4. Rute `/siswa` hanya bisa diakses oleh role siswa, dan `/guru` hanya oleh role guru.
5. Keempat media TPACK tampil dan berfungsi: scrapbook, poster interaktif, video Lumi, Misi Inti Bumi (perjalanan 2D dan simulasi drag and drop).
6. Simulasi drag and drop dapat digunakan dengan mouse dan sentuhan, serta memiliki tombol Mode Presentasi Hasil Pengamatan.
7. Game memuat soal dari Supabase (`category = game_kuis`), memakai musik latar bersama, dan menyimpan skor ke `student_scores`.
8. Bank Soal menampilkan 4 kartu subtopik kanonik dengan jumlah soal, status, nilai terakhir, dan nilai terbaik. Setiap subtopik berisi 10 soal, tanpa timer, dapat diulang, menampilkan nilai langsung 0-100, kunci, dan pembahasan, serta menyimpan riwayat `activity_type = 'bank_soal'`.
9. Guru dapat membuat kelas dengan kode unik 6 karakter.
10. Guru dapat melakukan CRUD soal `bank_soal`, `cbt`, dan `game_kuis`, memperbarui kunci jawaban dan pembahasan, dengan indikator kelengkapan 10 soal per subtopik untuk Bank Soal dan CBT.
11. Guru dapat membuat ujian CBT dengan pengaturan lengkap. Publikasi hanya berhasil bila tepat 40 soal `cbt`, 10 dari setiap subtopik, semua berpilihan lengkap, dan satu kunci valid. Jika gagal, daftar kesalahan tampil dan status tetap Draft.
12. Ujian CBT hanya dapat dikerjakan siswa di kelas sasaran setelah Dipublikasikan dan dalam jendela waktu. Batas percobaan ditegakkan di database.
13. Selama ujian CBT berlangsung, respons server tidak pernah memuat `correct_answer` atau `explanation`. Penilaian, kepemilikan, kelas, publikasi, tenggat, dan KKM divalidasi di database melalui RPC.
14. Lembar ujian CBT menampilkan timer, navigasi nomor 1 sampai 40 dengan penanda abu-abu (belum dijawab), biru (sudah dijawab), kuning (ditandai), dan penanda soal aktif, simpan otomatis, lanjut setelah refresh, konfirmasi pengumpulan, serta kumpul otomatis saat waktu habis.
15. Setelah dikumpulkan, jawaban CBT terkunci. Nilai dan status LULUS atau BELUM LULUS mengikuti KKM. Pembahasan hanya tampil jika guru mengaktifkan `show_explanation`.
16. Nilai CBT tersimpan satu kali per percobaan di `student_scores` dengan `activity_type = 'cbt'` dan `cbt_attempt_id` unik; siswa tidak dapat menyisipkan nilai CBT secara langsung.
17. Halaman Hasil Ujian guru menampilkan statistik total peserta, lulus, belum lulus, rata-rata, tertinggi, terendah, persentase ketuntasan, dan grafik; tabel No, Nama Siswa, Kelas, Nilai, KKM, Status, Tanggal; pencarian nama, filter ujian/kelas/status, pengurutan nilai, riwayat percobaan per siswa, detail jawaban, serta ekspor CSV dan Excel.
18. Guru dapat melihat rekap nilai per kelas (termasuk nilai terbaik CBT) dan mengekspor ke CSV atau Excel.
19. Ujian CBT hanya dapat dihapus bila belum memiliki percobaan. Soal CBT yang terpasang di ujian non-Draft tidak dapat diubah atau dihapus.
20. Tersedia 80 soal seed Bahasa Indonesia yang valid (40 `bank_soal` + 40 `cbt`, 10 per subtopik per kategori) melalui migrasi SQL, bukan hardcode frontend.
21. Menu siswa berisi 9 menu dan menu guru berisi 10 tab sesuai daftar pada bagian 9.3 dan 9.4, dengan Riwayat Nilai dan Profil berfungsi.
22. Tidak ada soal kuis yang di-hardcode di komponen. `service_role` tidak pernah muncul di frontend.
23. Seluruh state loading, kosong, dan error ditangani dengan pesan Bahasa Indonesia yang ramah, tanpa error console.
24. `npm run build` berhasil dan fitur lama (auth, materi, video Lumi, Misi Inti Bumi, game, musik, analytics, pemindahan kelas) tetap berjalan.

---

## 16. Indikator Keberhasilan

| Indikator | Target |
|---|---|
| Keberhasilan login/daftar | >= 95% percobaan valid berhasil |
| Penyelesaian alur belajar siswa (scrapbook sampai CBT) | >= 80% siswa uji coba menyelesaikan |
| Penyimpanan skor | 100% aktivitas selesai tercatat di `student_scores` |
| Ketepatan penilaian CBT | 100% nilai dan status kelulusan dihitung server sesuai KKM |
| Ketepatan akses peran | 0 kasus akses lintas peran pada pengujian |
| Kebocoran kunci jawaban CBT | 0 kunci jawaban terkirim ke siswa selama ujian |
| Kepuasan guru (kemudahan kelola soal/ujian/nilai) | Skor umpan balik >= 4 dari 5 |
| Pemahaman siswa (pre-test ke post-test) | Terjadi peningkatan skor rata-rata |

---

## 17. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Integrasi game dari repo terpisah memunculkan konflik dependensi | Pengembangan tertunda | Tetapkan satu codebase, satu Supabase client, uji integrasi bertahap |
| Soal tidak tampil karena skema/kueri salah | Fitur belajar terganggu | Patuhi skema tabel sebagai source of truth, tambah penanganan error |
| Migrasi CBT belum dijalankan di database | Menu Bank Soal kosong dan CBT belum aktif | Tampilkan pesan ramah; jalankan tiga migrasi berurutan di SQL Editor dan verifikasi dengan kueri di `supabase/README.md` |
| Kunci jawaban CBT bocor ke browser siswa | Kecurangan ujian | RLS menutup `questions` kategori `cbt` dan `cbt_answers`; RPC tidak mengirim kunci selama ujian; penilaian di server |
| Siswa kehilangan jawaban saat refresh atau koneksi putus | Nilai tidak adil | Simpan otomatis per perubahan, antrean simpan sebelum kumpul, resume percobaan dari database, kumpul otomatis saat waktu habis |
| Guru tidak sengaja mengubah soal CBT saat ujian berjalan | Soal ujian berubah di tengah jalan | Trigger `questions_guard_cbt_published` dan penguncian ujian non-Draft |
| Siswa kesulitan memakai drag and drop di perangkat sentuh | Simulasi gagal dipakai di kelas | Gunakan pointer events dan uji di tablet/HP |
| Kebocoran akses data antar peran | Risiko privasi | Terapkan RLS Supabase, RPC `security definer`, dan guard di sisi routing |
| Video eksternal (Lumi/YouTube) tidak dapat dimuat | Materi prinsip terganggu | Sediakan pesan fallback dan cek koneksi; siapkan cadangan tautan ke tab baru |
| Performa lambat di perangkat rendah | Pengalaman siswa buruk | Optimasi aset, kompres video/gambar, batasi beban render |

---

## 18. Rencana Tahapan Pengembangan (Milestone)

| Tahap | Lingkup | Keluaran |
|---|---|---|
| M1 - Fondasi | Setup project React/Vite, Supabase client, skema database, auth & role guard | Login/daftar + proteksi rute berjalan |
| M2 - Landing & Gatekeeper | Landing page sesuai desain ramah anak, video cuplikan, pratinjau media, AuthGuardModal | Landing page publik terkunci dengan benar |
| M3 - Modul Belajar Siswa | Scrapbook, poster interaktif, video Lumi, Misi Inti Bumi (Journey to Core dan simulasi drag and drop) | Alur belajar TPACK lengkap |
| M4 - Integrasi Game & Bank Soal | Integrasi `petualangan-bumi`, tarik soal dari DB, simpan skor, Bank Soal mandiri 4 subtopik | Game dan Bank Soal tersimpan nilainya |
| M5 - Dashboard Guru | CRUD kelas/soal/kunci jawaban, rekap nilai, ekspor CSV/Excel | Guru dapat mengelola pembelajaran end-to-end |
| M6 - Bank Soal & CBT | Tiga migrasi SQL, seed 80 soal, RPC CBT aman, Bank Soal siswa, lembar ujian CBT, manajemen ujian, hasil ujian guru, Riwayat Nilai, Profil | Latihan mandiri dan ujian akhir berbasis server berjalan |
| M7 - Uji Coba & Perbaikan | Uji fungsional, uji perangkat sentuh, uji peran akses, uji CBT (timer, simpan, resume, kumpul, KKM), perbaikan UX | Produk siap dipakai untuk pembelajaran |

---

## 19. Ketergantungan

- Akun dan proyek Supabase aktif (URL + anon key).
- Akses ke repositori game `petualangan-bumi`.
- Aset video cuplikan tersedia di `assets/video/spoiler-bumi.mp4`.
- Tautan video interaktif Lumi dapat diakses publik/sekolah.
- Lingkungan pengembangan Node.js dan npm.
- Tiga migrasi Bank Soal dan CBT (`202612260001` sampai `202612260003`) dijalankan berurutan oleh pemilik proyek di Supabase SQL Editor sebelum fitur CBT dan seed soal digunakan di produksi.

---

## 20. Asumsi

- Guru memiliki akses internet saat mengelola kelas dan soal.
- Siswa menggunakan perangkat dengan browser modern (laptop/tablet/ponsel).
- Satu siswa tergabung dalam satu kelas aktif.
- Konten soal dan pembahasan disiapkan/diverifikasi oleh guru atau penyusun materi.
- Server database memakai zona waktu yang konsisten untuk perhitungan jendela waktu ujian dan tenggat percobaan.

---

## 21. Referensi

- Repositori utama: https://github.com/findi26/portal-belajar-bumi
- Repositori game: https://github.com/findi26/petualangan-bumi
- Dokumen aturan pengembangan: `AGENTS.md` (repositori utama)
- Ringkasan produk: `README.md` (repositori utama)
- Panduan database dan RPC: `supabase/README.md`

---

## 22. Catatan Penutup

PRD ini disusun agar pengembangan produk tetap fokus pada kebutuhan belajar siswa SD, kemudahan kerja guru, dan keselarasan dengan pemetaan TPACK. Bila ada penambahan fitur baru, perubahan sebaiknya dievaluasi terhadap tujuan pembelajaran, beban penggunaan di kelas, dan konsistensi data pada Supabase.

---

## 23. Riwayat Perubahan

| Versi | Tanggal | Perubahan |
|---|---|---|
| 1.0 | 10 Desember 2026 | Dokumen awal: landing page, auth, modul TPACK siswa, dashboard guru dasar, skema 4 tabel |
| 1.1 | 26 Desember 2026 | Bank Soal Mandiri 4 subtopik kanonik, Computer Based Test 40 soal dengan penilaian server, RPC dan trigger keamanan, seed 80 soal, Hasil Ujian dan ekspor, Riwayat Nilai, Profil, pembaruan menu siswa (9) dan guru (10) |
