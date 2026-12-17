# PRD - Kelas Digital: Petualangan Bawah Tanah Bumi

## 1. Ringkasan Dokumen

| Item | Keterangan |
|---|---|
| Nama produk | Kelas Digital: Petualangan Bawah Tanah Bumi |
| Jenis produk | Platform pembelajaran web interaktif (EdTech) |
| Versi dokumen | 1.0 |
| Tanggal | 10 Desember 2026 |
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
- Dashboard siswa: scrapbook digital, poster interaktif, video pembelajaran, simulasi drag and drop, game petualangan, bank soal.
- Dashboard guru: pengelolaan kelas, bank soal, soal game, kunci jawaban, rekap nilai.
- Integrasi modul game dari repositori `petualangan-bumi` ke repositori utama.
- Penyimpanan data terpusat di Supabase (Auth + PostgreSQL).
- Pencatatan skor siswa untuk simulasi, game, dan bank soal.
- Ekspor rekap nilai ke CSV.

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

| Sub-Topik | Tipe Pengetahuan | Media Teknologi | Pendekatan Pedagogi | Implementasi di Produk |
|---|---|---|---|---|
| 1. Pengertian dan susunan lapisan bumi (Kerak, Mantel, Inti Luar, Inti Dalam) | Fakta | Scrapbook Digital (teks singkat dan ilustrasi penampang bumi) | Observasi dan tanya jawab interaktif | Modul Scrapbook Digital di dashboard siswa |
| 2. Karakteristik tiap lapisan bumi (ketebalan, suhu, bahan penyusun) | Konsep | Poster Gambar Digital Interaktif dan Game Kuis Interaktif | Diskusi kelompok dan Game-Based Learning | Poster Interaktif + Game Petualangan Bumi |
| 3. Prinsip pergerakan material mantel dan lempeng bumi | Prinsip | Video Animasi Pembelajaran | Observasi video dan diskusi sebab-akibat | Video pembelajaran lengkap dengan panduan observasi |
| 4. Langkah mengidentifikasi dan mengurutkan struktur bumi | Prosedural | Simulasi Digital Drag and Drop | Eksplorasi terbimbing, praktik simulasi, presentasi hasil | Simulasi Drag and Drop + Mode Presentasi Hasil Pengamatan |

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
| Melihat rekap nilai | Tidak | Terbatas (milik sendiri, bila disediakan) | Ya (per kelas) |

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
6. **Bank Soal Evaluasi**:
   - Menampilkan soal dari tabel `questions` dengan `category = 'bank_soal'`.
   - Menampilkan pembahasan (`explanation`) setelah siswa selesai.
   - Menyimpan nilai ke `student_scores` dengan `activity_type = 'bank_soal'`.

### 9.4 Dashboard Guru (`/guru`)
1. **Pengelolaan Kelas**: membuat kelas baru, menghasilkan `class_code` unik (6 karakter alfanumerik), melihat daftar siswa per kelas.
2. **Pengelolaan Bank Soal**: CRUD soal dengan `category = 'bank_soal'`.
3. **Pengelolaan Soal Game**: CRUD soal dengan `category = 'game_kuis'`.
4. **Pengelolaan Kunci Jawaban**: memperbarui `correct_answer` (A/B/C/D) dan `explanation` untuk semua soal.
5. **Pengelolaan Hasil Nilai Murid**:
   - Menampilkan rekap nilai simulasi, game, dan bank soal.
   - Dapat difilter berdasarkan `class_id`.
   - Dapat diekspor ke CSV.

### 9.5 Pengelolaan Data Soal
1. Setiap soal memiliki sub-topik TPACK yang jelas.
2. Opsi jawaban disimpan dalam format JSONB (`A`, `B`, `C`, `D`).
3. Soal tidak boleh di-hardcode di kode; semua soal diambil dari Supabase.
4. Perubahan soal oleh guru langsung berdampak ke game/bank soal yang membaca data dari database.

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
- Kunci yang disimpan di frontend hanya `VITE_SUPABASE_ANON_KEY`.
- Akses data dibatasi dengan kebijakan Row Level Security (RLS) di Supabase sesuai peran.
- Rute dashboard dilindungi pengecekan sesi dan peran.
- Data siswa (nama, nilai) hanya dapat diakses oleh pihak yang berhak (guru kelas terkait dan siswa pemilik data).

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
├── src/
│   ├── lib/
│   │   └── supabaseClient.js
│   ├── components/
│   │   ├── AuthGuardModal.jsx
│   │   ├── ScrapbookViewer.jsx
│   │   ├── InteractivePoster.jsx
│   │   ├── EarthDragDropSim.jsx
│   │   └── game/                  # modul dari repo petualangan-bumi
│   └── pages/
│       ├── LandingPage.jsx
│       ├── LoginRegister.jsx
│       ├── siswa/
│       │   └── StudentDashboard.jsx
│       └── guru/
│           └── TeacherDashboard.jsx
```

Catatan: struktur di atas adalah struktur target pengembangan aplikasi React. Kondisi repositori saat ini masih berupa landing page statis (`index.html`) dan perlu dimigrasikan/ditata sesuai struktur target saat implementasi.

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
| category | TEXT | `bank_soal` atau `game_kuis` |
| sub_topic | TEXT | Sub-topik TPACK |
| question_text | TEXT | Teks pertanyaan |
| options | JSONB | `{"A":"...","B":"...","C":"...","D":"..."}` |
| correct_answer | TEXT | `A`/`B`/`C`/`D` |
| explanation | TEXT | Pembahasan jawaban |
| created_by | UUID (FK profiles.id) | Guru pembuat soal |

### 12.4 Tabel `student_scores`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | Identitas skor |
| student_id | UUID (FK profiles.id) | Siswa pemilik skor |
| activity_type | TEXT | `game_petualangan` / `bank_soal` / `simulasi_drag_drop` |
| score | INTEGER | Skor yang diperoleh |
| max_score | INTEGER | Skor maksimum |
| details | JSONB | Detail jawaban/urutan lapisan/catatan |
| completed_at | TIMESTAMPTZ | Waktu selesai |

---

## 13. Alur Pengguna (User Flow)

### 13.1 Pengunjung
1. Membuka landing page.
2. Melihat sapaan, tujuan, video cuplikan, dan pratinjau media.
3. Mengklik tombol/materi interaktif.
4. Sistem menampilkan `AuthGuardModal` dan mengarahkan ke Login/Daftar.

### 13.2 Siswa
1. Mendaftar/masuk dengan peran siswa dan kode kelas.
2. Masuk ke dashboard siswa.
3. Belajar berurutan: Scrapbook -> Poster Interaktif -> Video -> Simulasi -> Game -> Bank Soal.
4. Menyelesaikan simulasi/game/bank soal.
5. Sistem menyimpan skor ke `student_scores`.

### 13.3 Guru
1. Mendaftar/masuk dengan peran guru.
2. Membuat kelas dan membagikan `class_code`.
3. Mengelola bank soal, soal game, dan kunci jawaban.
4. Memantau rekap nilai siswa per kelas.
5. Mengekspor nilai ke CSV bila diperlukan.

---

## 14. Konten dan Aset

| Aset | Sumber/Lokasi | Penggunaan |
|---|---|---|
| Video cuplikan | `assets/video/spoiler-bumi.mp4` | Preview di landing page, autoplay muted |
| Video pembelajaran lengkap | Video interaktif Lumi (`https://app.lumi.education/run/AqqJvd`) | Materi prinsip pergerakan mantel |
| Ilustrasi lapisan bumi | Aset internal proyek | Scrapbook dan poster interaktif |
| Soal bank soal & game | Tabel `questions` di Supabase | Evaluasi dan kuis game |
| Komponen game | Repo `petualangan-bumi` | Modul game di dashboard siswa |

Catatan aset: pastikan ilustrasi dan teks ramah anak, akurat secara materi IPAS, dan memiliki hak pakai yang jelas.

---

## 15. Kriteria Penerimaan (Acceptance Criteria)

1. Pengunjung yang belum login tidak dapat menjalankan fitur interaktif di landing page dan selalu melihat modal ajakan login/daftar.
2. Pengguna dapat mendaftar/masuk sebagai siswa atau guru dan diarahkan ke dashboard yang sesuai.
3. Siswa dengan kode kelas valid berhasil terhubung ke kelas yang benar.
4. Rute `/siswa` hanya bisa diakses oleh role siswa, dan `/guru` hanya oleh role guru.
5. Keempat media TPACK tampil dan berfungsi: scrapbook, poster interaktif, video, simulasi drag and drop.
6. Simulasi drag and drop dapat digunakan dengan mouse dan sentuhan, serta memiliki tombol Mode Presentasi Hasil Pengamatan.
7. Game memuat soal dari Supabase (`category = game_kuis`) dan menyimpan skor ke `student_scores`.
8. Bank soal memuat soal dari Supabase (`category = bank_soal`), menampilkan pembahasan, dan menyimpan skor.
9. Guru dapat membuat kelas dengan kode unik 6 karakter.
10. Guru dapat melakukan CRUD soal bank soal dan soal game, serta memperbarui kunci jawaban dan pembahasan.
11. Guru dapat melihat rekap nilai per kelas dan mengekspor ke CSV.
12. Tidak ada soal kuis yang di-hardcode di komponen.
13. Seluruh state loading/error ditangani dengan pesan Bahasa Indonesia yang ramah.

---

## 16. Indikator Keberhasilan

| Indikator | Target |
|---|---|
| Keberhasilan login/daftar | >= 95% percobaan valid berhasil |
| Penyelesaian alur belajar siswa (scrapbook sampai bank soal) | >= 80% siswa uji coba menyelesaikan |
| Penyimpanan skor | 100% aktivitas selesai tercatat di `student_scores` |
| Ketepatan akses peran | 0 kasus akses lintas peran pada pengujian |
| Kepuasan guru (kemudahan kelola soal/nilai) | Skor umpan balik >= 4 dari 5 |
| Pemahaman siswa (pre-test ke post-test) | Terjadi peningkatan skor rata-rata |

---

## 17. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Integrasi game dari repo terpisah memunculkan konflik dependensi | Pengembangan tertunda | Tetapkan satu codebase, satu Supabase client, uji integrasi bertahap |
| Soal tidak tampil karena skema/kueri salah | Fitur belajar terganggu | Patuhi skema tabel sebagai source of truth, tambah penanganan error |
| Siswa kesulitan memakai drag and drop di perangkat sentuh | Simulasi gagal dipakai di kelas | Gunakan pointer events dan uji di tablet/HP |
| Kebocoran akses data antar peran | Risiko privasi | Terapkan RLS Supabase dan guard di sisi routing |
| Video eksternal (Lumi/YouTube) tidak dapat dimuat | Materi prinsip terganggu | Sediakan pesan fallback dan cek koneksi; siapkan cadangan tautan ke tab baru |
| Performa lambat di perangkat rendah | Pengalaman siswa buruk | Optimasi aset, kompres video/gambar, batasi beban render |

---

## 18. Rencana Tahapan Pengembangan (Milestone)

| Tahap | Lingkup | Keluaran |
|---|---|---|
| M1 - Fondasi | Setup project React/Vite, Supabase client, skema database, auth & role guard | Login/daftar + proteksi rute berjalan |
| M2 - Landing & Gatekeeper | Landing page sesuai desain ramah anak, video cuplikan, pratinjau media, AuthGuardModal | Landing page publik terkunci dengan benar |
| M3 - Modul Belajar Siswa | Scrapbook, poster interaktif, video, simulasi drag and drop + mode presentasi | Alur belajar TPACK lengkap |
| M4 - Integrasi Game & Bank Soal | Integrasi `petualangan-bumi`, tarik soal dari DB, simpan skor | Game dan bank soal tersimpan nilainya |
| M5 - Dashboard Guru | CRUD kelas/soal/kunci jawaban, rekap nilai, ekspor CSV | Guru dapat mengelola pembelajaran end-to-end |
| M6 - Uji Coba & Perbaikan | Uji fungsional, uji perangkat sentuh, uji peran akses, perbaikan UX | Produk siap dipakai untuk pembelajaran |

---

## 19. Ketergantungan

- Akun dan proyek Supabase aktif (URL + anon key).
- Akses ke repositori game `petualangan-bumi`.
- Aset video cuplikan tersedia di `assets/video/spoiler-bumi.mp4`.
- Tautan video interaktif Lumi dapat diakses publik/sekolah.
- Lingkungan pengembangan Node.js dan npm.

---

## 20. Asumsi

- Guru memiliki akses internet saat mengelola kelas dan soal.
- Siswa menggunakan perangkat dengan browser modern (laptop/tablet/ponsel).
- Satu siswa tergabung dalam satu kelas aktif.
- Konten soal dan pembahasan disiapkan/ diverifikasi oleh guru atau penyusun materi.

---

## 21. Referensi

- Repositori utama: https://github.com/findi26/portal-belajar-bumi
- Repositori game: https://github.com/findi26/petualangan-bumi
- Dokumen aturan pengembangan: `AGENTS.md` (repositori utama)
- Ringkasan produk: `README.md` (repositori utama)

---

## 22. Catatan Penutup

PRD ini disusun agar pengembangan produk tetap fokus pada kebutuhan belajar siswa SD, kemudahan kerja guru, dan keselarasan dengan pemetaan TPACK. Bila ada penambahan fitur baru, perubahan sebaiknya dievaluasi terhadap tujuan pembelajaran, beban penggunaan di kelas, dan konsistensi data pada Supabase.
