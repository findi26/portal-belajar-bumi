# Catatan Serah Terima Proyek Portal Belajar Bumi (`note.md`)

Diperbarui: 29 Desember 2026. File ini dibuat sebagai pegangan saat berpindah sesi atau model apabila terkena limit. **Tidak ada token rahasia (`sbp_`, `gho_`, atau `service_role`) yang disimpan di file ini.**

## Info Repositori & Situs Live
- Folder lokal: `d:\Gede  Pasek Ary Sugiantara\Obsidian\My Scond Brains\portal-belajar-bumi-build`
- Repo GitHub: `https://github.com/findi26/portal-belajar-bumi` (branch `main`)
- Situs live (GitHub Pages): `https://findi26.github.io/portal-belajar-bumi/`
- Akun GitHub untuk commit dan push: `findi26 <dairyfindi@gmail.com>`
- Project Supabase: `nmdhchquaespbmrjqszj` (`https://nmdhchquaespbmrjqszj.supabase.co`)

## Akun Demo Presentasi (aktif di `/login`)
- **Guru:** `dairyfindi@gmail.com` / sandi `Findi2627`
- **Murid:** `findiani2606@gmail.com` / sandi `Findi26`
- **Kelas simulasi:** `V (YP4TV3)` milik guru `dairyfindi@gmail.com`
- **Catatan keamanan:** Setelah presentasi selesai, ganti kata sandi kedua akun tersebut (atau kembali ke akun demo terpisah) dan cabut (*revoke*) token Supabase yang pernah dikirim di chat.

## Migrasi Database Supabase (001 sampai 007 sudah dijalankan)
1. `202612260001_bank_soal_cbt_schema.sql` (skema CBT, RLS, trigger)
2. `202612260002_bank_soal_cbt_rpc.sql` (RPC CBT aman dan penilaian server)
3. `202612260003_seed_soal.sql` (80 soal awal: 40 `bank_soal`, 40 `cbt`)
4. `202612260004_akun_siswa_username.sql` (kolom `username`, `participant_no`, RPC `guru_tambah_siswa`)
5. `202612290005_bank_soal_dokumen_dosen.sql` (20 soal `bank_soal` tambahan)
6. `202612290006_data_simulasi_presentasi.sql` (5 akun siswa simulasi `adi.pratama`, `putri.ayuning`, `budi.santoso`, `citra.kirana`, `rizky.saputra` sandi `Siswa123!`, 1 ujian CBT terpublikasi 40 soal, 6 `cbt_attempts`, 240 `cbt_answers`, 21 `student_scores`, 30 `learning_events`)
7. `202612290007_soal_game_kuis.sql` (10 soal pilihan ganda `game_kuis` dengan subtopik `Kuis Petualangan`, idempoten dengan `ON CONFLICT (id) DO NOTHING`, pembuat akun guru `dairyfindi@gmail.com`). Migrasi ini sudah dieksekusi ke database produksi.

Hasil verifikasi jumlah soal produksi setelah migrasi 007: `bank_soal=61`, `cbt=40`, `game_kuis=10`.

## Riwayat Commit Terbaru
- `ff91d81`: feat: lengkapi game 5 level, seed soal game, dan ganti judul menjadi Simulasi
- `b155a94`: fix: kecilkan ikon SVG tanda seru pada umpan balik game
- `9b03584`: fix: urutkan label opsi CBT A-D, perbaiki layout CBT mobile dan impor JSON
- `f992a3f`: fix: perbaiki modal blur dan overlay CBT, impor JSON game, rapikan kunci jawaban
- `329768c`: feat: perbarui akun demo login, tambah unggah file JSON, dan migrasi data simulasi
- `ff85838`: feat: tambah 20 bank soal struktur bumi dan akun demo di halaman login

## Revisi Terbaru (commit `ff91d81`, sudah di-push dan live)
1. **Game Petualangan menjadi 5 level**
   - `public/game/index.html`: `LEVELS` kini berisi 5 aktivitas berurutan: Drag & Drop, Mengurutkan, Mengelompokkan, Mencocokkan, dan Kuis Petualangan.
   - `state.levelStars` memakai 5 slot, termasuk saat muat data lama (3 slot lama otomatis menjadi `[bintang1, bintang2, bintang3, 0, 0]`) dan saat reset.
   - Level 4 `cocok` sekarang memanggil `finishChallenge(..., 'cocok')` sehingga bintang tersimpan dan level 5 terbuka. Level 5 `kuis` memanggil `finishKuisChallenge()` yang menyimpan bintang ke `levelStars[4]` serta mencatat skor dengan `level: 5`.
   - Tombol lanjut ke aktivitas berikutnya muncul sampai level 5, ikon aktivitas `cocok` dan `kuis` ditambahkan, batas lencana disesuaikan menjadi semua 5 aktivitas 3 bintang dan total 15 bintang.
2. **Teks kuis hitam dan terbaca**
   - Opsi jawaban kuis di `public/game/index.html` memakai `color:#4A2C00` eksplisit dengan latar putih, menggantikan teks putih yang mewarisi warna panel.
   - Hasil uji di browser: warna terhitung opsi kuis adalah `rgb(74, 44, 0)` baik di halaman game langsung maupun di dalam iframe portal.
3. **Judul "Misi Inti Bumi" diganti menjadi "Simulasi"**
   - Diperbarui di `LandingPage.jsx`, `JourneyToCore.jsx`, `StudentDashboard.jsx`, `RiwayatNilai.jsx`, `AnalitikBelajar.jsx`, `TeacherDashboard.jsx` (termasuk header ekspor CSV/Excel), dan `README.md`.
   - ID internal seperti `simulasi` dan `simulasi_drag_drop` tidak diubah agar data dan navigasi lama tetap berjalan.
4. **Soal Game tersedia di fitur guru**
   - `GamePetualangan.jsx` memuat soal dari tabel `questions` dengan kategori `game_kuis`, lalu mengirimkannya ke iframe game lewat `PORTAL_QUIZ_QUESTIONS`.
   - Migrasi `202612290007_soal_game_kuis.sql` dijalankan ke Supabase produksi. Tab **Soal Game** guru menampilkan **Daftar Soal (10)** dan game memuat 10 soal tersebut.
5. **Dokumentasi**
   - `README.md` dan `note.md` diperbarui sesuai lima aktivitas game dan penamaan Simulasi.

## Verifikasi yang Sudah Dilakukan
- `npm run build`: berhasil (Vite, 1660 modul).
- Uji lokal Chrome headless terhadap `npm run preview` (`http://127.0.0.1:4173/portal-belajar-bumi/`): 15 dari 15 pemeriksaan lolos, mencakup:
  - game langsung: 5 level, 5 kartu peta, hanya level 1 terbuka di awal, Level 4 Mencocokkan selesai dan menyimpan 3 bintang, tombol lanjut ke Kuis Petualangan muncul, Level 5 selesai dan menyimpan bintang ke slot ke-5, semua level terbuka dengan total 15 bintang, serta migrasi data lama 3 slot menjadi 5 slot;
  - kuis: soal tampil dan seluruh opsi berwarna `rgb(74, 44, 0)`;
  - guru: login demo, tab Soal Game menampilkan 10 soal, tidak ada label lama, Rekap Nilai memakai Simulasi;
  - murid: menu dan halaman Simulasi memakai judul Simulasi, Riwayat Nilai memakai Simulasi, iframe game memuat 5 level dan 10 soal dari Supabase.
- Deploy GitHub Actions **Deploy to GitHub Pages** untuk commit `ff91d81`: sukses.
- Uji live Chrome headless terhadap `https://findi26.github.io/portal-belajar-bumi/`: 12 dari 12 pemeriksaan lolos, mencakup landing page, login guru dan murid, Soal Game dengan **Daftar Soal (10)**, Rekap Nilai, halaman Simulasi, 5 level game di iframe, 10 soal dari database, dan teks opsi kuis gelap `rgb(74, 44, 0)`.
- Pengujian live hanya membuka tampilan dan kuis tanpa menekan tombol periksa, sehingga tidak menambah data skor ke database produksi.

## Revisi Sebelumnya yang Sudah Di-commit
1. **Fix blur penuh di Bank Soal / Modal & Impor JSON (Bank, CBT, Game)**
   - `src/components/Modal.jsx`: dirender memakai `createPortal(..., document.body)` agar `position: fixed; inset: 0; backdrop-filter: blur(3px)` tidak lagi terjebak di dalam container `.animate-in` yang punya `transform`.
   - `src/index.css`: hapus `both` dari `.animate-in` agar tidak meninggalkan `transform` stacking context setelah animasi selesai.
   - `src/lib/questionImport.js`: bersihkan BOM UTF-8 (`\uFEFF`), dukung wrapper `{ questions }`, `{ soal }`, `{ items }`, `{ data }`, dan tambah opsi `allowFreeSubtopic` untuk `game_kuis`.
   - `src/components/guru/QuestionManagement.jsx` (dipakai Bank Soal & Soal CBT): tombol **Pilih File JSON**, validasi ekstensi/ukuran 2 MB, indikator nama file.
   - `src/pages/guru/TeacherDashboard.jsx` (`KelolaSoal` untuk **Soal Game**): ditambahkan fitur **Impor Soal (JSON)** + unggah file `.json` yang sama.
2. **Fix overlay CBT saat mengerjakan soal**
   - `src/components/cbt/CBTExam.jsx`: overlay lembar ujian (`cbt-exam-overlay`) dipindahkan ke `createPortal(..., document.body)` agar selalu tampil penuh di HP maupun laptop dan tidak terjebak di dalam `.animate-in` milik dashboard siswa.
3. **Redesign Pengelolaan Kunci Jawaban**
   - `src/pages/guru/TeacherDashboard.jsx` (`KelolaKunci`): dipisahkan per tab kategori (**Bank Soal**, **Soal CBT**, **Soal Game**) lengkap dengan jumlah soal tiap kategori, filter subtopik, kotak pencarian, pratinjau pilihan A-D yang bisa diklik langsung untuk memilih kunci, `<textarea>` untuk pembahasan, serta indikator **Belum disimpan**.

## Item yang Masih Perlu Dicek / Konfirmasi Tuan Dary
1. **Tanda seru yang terlalu besar di game**: Crizz sudah mengecek `public/game/index.html` dan `src/components/game/GamePetualangan.jsx`, tetapi belum menemukan ikon atau karakter `!` berukuran besar. Perlu tangkapan layar atau lokasi layar (menu, peta, poster, kuis, atau Simulasi) agar dapat diperbaiki secara tepat.
2. **Verifikasi bug spesifik CBT di HP/laptop**: Setelah perbaikan `createPortal` di-deploy, uji ulang alur siswa mengerjakan soal CBT (`mulai -> jawab -> pindah nomor -> kumpulkan`). Jika masih ada error tertentu, catat pesan error atau tangkapan layarnya.
