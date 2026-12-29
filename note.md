# Catatan Serah Terima Proyek Portal Belajar Bumi (`note.md`)

Diperbarui: 29 Desember 2026. File ini dibuat sebagai pegangan saat berpindah sesi atau model apabila terkena limit. **Tidak ada token rahasia (`sbp_`, `gho_`, atau `service_role`) yang disimpan di file ini.**

## Info Repositori & Situs Live
- Folder lokal: `d:\Gede  Pasek Ary Sugiantara\Obsidian\My Scond Brains\portal-belajar-bumi-build`
- Repo GitHub: `https://github.com/findi26/portal-belajar-bumi` (branch `main`)
- Situs live (GitHub Pages): `https://findi26.github.io/portal-belajar-bumi/`
- Akun GitHub untuk push: `findi26` (jika `403`, jalankan `gh auth switch -u findi26` atau `gh auth login -h github.com`)
- Project Supabase: `nmdhchquaespbmrjqszj` (`https://nmdhchquaespbmrjqszj.supabase.co`)

## Akun Demo Presentasi (aktif di `/login`)
- **Guru:** `dairyfindi@gmail.com` / sandi `Findi2627`
- **Murid:** `findiani2606@gmail.com` / sandi `Findi26`
- **Kelas simulasi:** `V (YP4TV3)` milik guru `dairyfindi@gmail.com`
- **Catatan keamanan:** Setelah presentasi selesai, ganti kata sandi kedua akun tersebut (atau kembali ke akun demo terpisah) dan cabut (*revoke*) token Supabase yang pernah dikirim di chat.

## Migrasi Database Supabase (001 sampai 006 sudah dijalankan)
1. `202612260001_bank_soal_cbt_schema.sql` (skema CBT, RLS, trigger)
2. `202612260002_bank_soal_cbt_rpc.sql` (RPC CBT aman dan penilaian server)
3. `202612260003_seed_soal.sql` (80 soal awal: 40 `bank_soal`, 40 `cbt`)
4. `202612260004_akun_siswa_username.sql` (kolom `username`, `participant_no`, RPC `guru_tambah_siswa`)
5. `202612290005_bank_soal_dokumen_dosen.sql` (20 soal `bank_soal` tambahan)
6. `202612290006_data_simulasi_presentasi.sql` (5 akun siswa simulasi `adi.pratama`, `putri.ayuning`, `budi.santoso`, `citra.kirana`, `rizky.saputra` sandi `Siswa123!`, 1 ujian CBT terpublikasi 40 soal, 6 `cbt_attempts`, 240 `cbt_answers`, 21 `student_scores`, 30 `learning_events`)

## Riwayat Commit Terbaru
- `ff85838`: tambah 20 bank soal struktur bumi dan akun demo di halaman login
- `329768c`: perbarui akun demo login, tambah unggah file JSON, dan migrasi data simulasi

## Pekerjaan yang Sudah Selesai pada Revisi Terbaru (belum di-commit jika masih di working tree)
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
1. **Tanda seru yang terlalu besar di game**: Crizz sudah mengecek `public/game/index.html` dan `src/components/game/GamePetualangan.jsx`, tetapi belum menemukan ikon atau karakter `!` berukuran besar. Perlu tangkapan layar atau lokasi layar (menu, peta, poster, kuis, atau Misi Inti Bumi) agar dapat diperbaiki secara tepat.
2. **Verifikasi bug spesifik CBT di HP/laptop**: Setelah perbaikan `createPortal` di-deploy, uji ulang alur siswa mengerjakan soal CBT (`mulai -> jawab -> pindah nomor -> kumpulkan`). Jika masih ada error tertentu, catat pesan error atau tangkapan layarnya.
3. **Commit & push perubahan revisi ini** ke `origin main` (akun `findi26`) lalu verifikasi di `https://findi26.github.io/portal-belajar-bumi/`.
