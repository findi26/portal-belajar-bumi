# Panduan Database Supabase

Folder ini berisi skema dasar, kebijakan RLS, skrip analitik, dan lima migrasi untuk fitur **Bank Soal Mandiri**, **Computer Based Test (CBT)**, **Akun Siswa dengan Username**, serta **Bank Soal Tambahan dari Dokumen Struktur Lapisan Bumi**.

## 1. Urutan Penerapan

Jika proyek Supabase masih kosong, jalankan berkas berikut berurutan di **Supabase SQL Editor** memakai akun pemilik proyek:

1. `schema.sql` (tabel dasar dan trigger pendaftaran)
2. `rls.sql` (kebijakan Row Level Security tabel dasar)
3. `learning_analytics.sql` (tabel dan kebijakan learning analytics)
4. `migrations/202612260001_bank_soal_cbt_schema.sql`
5. `migrations/202612260002_bank_soal_cbt_rpc.sql`
6. `migrations/202612260003_seed_soal.sql`
7. `migrations/202612260004_akun_siswa_username.sql`
8. `migrations/202612290005_bank_soal_dokumen_dosen.sql`

Untuk proyek yang sudah berjalan (skema dasar, RLS, dan learning analytics sudah terpasang), cukup jalankan lima berkas migrasi pada langkah 4 sampai 8 secara berurutan. Kelima migrasi bersifat idempoten sehingga aman dijalankan ulang. Migrasi 005 hanya menambah soal dan dapat dijalankan sendiri jika empat migrasi sebelumnya sudah terpasang; database produksi sudah menjalankannya.

> Catatan keamanan: SQL Editor dijalankan oleh pemilik proyek. Jangan menaruh `service_role` key di frontend atau di berkas `.env` Vite. Frontend hanya memakai `VITE_SUPABASE_ANON_KEY` melalui satu instance `supabaseClient`.

## 2. Ringkasan Migrasi

| Berkas | Isi |
|---|---|
| `202612260001_bank_soal_cbt_schema.sql` | Memperluas kategori `questions` (`bank_soal`, `game_kuis`, `cbt`) dan `activity_type` `student_scores` (tambah `cbt`); membuat tabel `cbt_assessments`, `cbt_assessment_questions`, `cbt_attempts`, `cbt_answers`; menambah kolom `student_scores.cbt_attempt_id` unik; indeks; normalisasi subtopik lama; trigger subtopik kanonik; trigger pelindung peran; helper `is_guru()`; RLS semua tabel CBT. |
| `202612260002_bank_soal_cbt_rpc.sql` | Fungsi internal dan RPC publik CBT (`security definer`), trigger penjaga integritas publikasi/konfigurasi ujian, penjaga pilihan soal, dan pengunci soal CBT yang sudah terpasang pada ujian non-Draft. |
| `202612260003_seed_soal.sql` | 80 soal awal berkualitas: 40 `bank_soal` dan 40 `cbt`, masing-masing 10 soal untuk setiap subtopik kanonik. Memakai UUID deterministik dan `on conflict (id) do nothing`. |
| `202612260004_akun_siswa_username.sql` | Menambah kolom `profiles.username` (unik, huruf kecil) dan `profiles.participant_no`; membuat RPC `guru_tambah_siswa` agar guru dapat membuat akun siswa di Supabase Auth dengan email internal tetap `<username>@siswa.portalbelajarbumi.local`; mendaftarkan identitas email dan profil siswa. |
| `202612290005_bank_soal_dokumen_dosen.sql` | Menambah 20 soal pilihan ganda `bank_soal` dari dokumen Bank Soal Struktur Lapisan Bumi (4 subbab, 5 soal per subbab). Dokumen sumber tidak memuat kunci jawaban, jadi kunci dan pembahasan disusun berdasarkan materi IPAS lalu perlu diperiksa guru. Memakai UUID deterministik dan `on conflict (id) do nothing`, tidak mengubah data lama. |

## 3. Empat Subtopik Kanonik

Seluruh soal `bank_soal` dan `cbt` wajib memakai salah satu label berikut (dijaga trigger `questions_validate_subtopic`):

1. `Pengertian dan Susunan Lapisan Bumi`
2. `Karakteristik Tiap Lapisan Bumi`
3. `Pergerakan Material Mantel dan Lempeng Bumi`
4. `Mengidentifikasi dan Mengurutkan Struktur Bumi`

Subtopik lama (`Susunan Lapisan Bumi`, `Karakteristik Lapisan`, `Pergerakan Mantel & Lempeng`) dinormalisasi otomatis oleh migrasi 001. Soal `game_kuis` tidak diubah agar permainan tetap berjalan seperti sebelumnya.

## 4. Tabel Baru dan Perubahan

- `questions`
  - `category` kini menerima `bank_soal`, `game_kuis`, atau `cbt`.
  - Soal `cbt` tidak dapat dibaca langsung oleh siswa melalui RLS. Siswa hanya bisa membaca `bank_soal` dan `game_kuis`.
- `student_scores`
  - `activity_type` menerima nilai `cbt`.
  - Kolom baru `cbt_attempt_id` (unik, FK ke `cbt_attempts`) mencegah nilai ganda untuk satu percobaan.
  - Siswa tidak boleh menyisipkan baris `activity_type = 'cbt'`; baris nilai CBT hanya dibuat oleh fungsi finalisasi di database.
- `profiles`
  - Kolom baru sejak migrasi 004: `username` (huruf kecil, 3-30 karakter, hanya `a-z`, `0-9`, titik, dan garis bawah, unik) serta `participant_no` (nomor peserta, opsional).
  - `profiles` juga tetap menyimpan `id`, `full_name`, `role`, `class_id`, dan `created_at`.
- `cbt_assessments`
  - Ujian milik guru untuk satu kelas: `title`, `description`, `class_id`, `start_at`, `end_at`, `duration_minutes` (5 sampai 300), `max_attempts` (1 sampai 10), `kkm` (0 sampai 100), `shuffle_questions`, `shuffle_options`, `show_explanation`, `status` (`draft`, `published`, `closed`), `published_at`, `closed_at`.
- `cbt_assessment_questions`
  - Daftar soal yang dipilih untuk sebuah ujian (relasi ke `questions`).
- `cbt_attempts`
  - Percobaan siswa: `attempt_number`, `status` (`in_progress`, `submitted`), `started_at`, `expires_at`, `submitted_at`, `last_saved_at`, `score`, `correct_count`, `total_questions`, `passed`, `question_order`, `option_orders`.
- `cbt_answers`
  - Jawaban per soal dalam satu percobaan: `selected_answer`, `is_correct`, `is_flagged`, `answered_at`, `updated_at`.

## 5. RPC Publik (Hanya untuk `authenticated`)

Semua RPC mengembalikan JSONB dengan penanda `ok`. Semua validasi kepemilikan, peran, kelas, publikasi, tenggat, batas percobaan, dan penilaian dilakukan di database memakai `auth.uid()`.

### Siswa

| RPC | Parameter | Kegunaan |
|---|---|---|
| `cbt_start_attempt` | `p_assessment_id uuid` | Memulai atau melanjutkan percobaan yang masih berjalan. Memvalidasi status Dipublikasikan, keanggotaan kelas, jendela waktu, dan batas percobaan. Mengembalikan `{ ok, attempt, assessment, questions, answers }` tanpa kunci jawaban. |
| `cbt_get_attempt` | `p_attempt_id uuid` | Memuat ulang percobaan milik siswa (misalnya setelah refresh). Percobaan berstatus `submitted` mengembalikan `questions: []`. |
| `cbt_save_answer` | `p_attempt_id uuid`, `p_question_id uuid`, `p_selected_answer text`, `p_is_flagged boolean` | Menyimpan jawaban dan tanda ragu-ragu secara otomatis. Mengembalikan `{ ok, saved_at, remaining_seconds }` atau kode `expired` / `locked`. |
| `cbt_submit_attempt` | `p_attempt_id uuid` | Mengumpulkan jawaban, menilai di server, menyimpan status LULUS atau BELUM LULUS berdasarkan KKM, dan menulis `student_scores` secara idempoten. Mengembalikan `{ ok, result }`. |
| `cbt_get_result` | `p_attempt_id uuid` | Mengambil hasil percobaan milik siswa. Bagian `review` (kunci dan pembahasan) hanya disertakan jika guru mengaktifkan `show_explanation` atau pemanggil adalah guru pemilik ujian. |

### Guru

| RPC | Parameter | Kegunaan |
|---|---|---|
| `cbt_validate_assessment` | `p_assessment_id uuid` | Memeriksa syarat publikasi: tepat 40 soal `cbt`, 10 soal dari setiap subtopik, empat pilihan lengkap, dan satu kunci valid. Mengembalikan `{ ok, errors }`. |
| `cbt_publish_assessment` | `p_assessment_id uuid` | Memvalidasi lalu mengubah status Draft menjadi Dipublikasikan. |
| `cbt_close_assessment` | `p_assessment_id uuid` | Menutup ujian dan menyelesaikan percobaan siswa yang masih berjalan berdasarkan jawaban tersimpan. |
| `cbt_delete_assessment` | `p_assessment_id uuid` | Menghapus ujian hanya jika belum memiliki percobaan siswa. |
| `cbt_teacher_results` | `p_assessment_id uuid` | Mengambil daftar percobaan siswa untuk ujian milik guru beserta identitas dan nilai. |
| `guru_tambah_siswa` | `p_full_name text`, `p_username text`, `p_password text`, `p_class_id uuid`, `p_participant_no text default null` | Hanya guru pemilik kelas. Membuat akun siswa di Supabase Auth dengan email internal `<username>@siswa.portalbelajarbumi.local`, mendaftarkan identitas email, lalu menyimpan profil siswa (`role = 'siswa'`, `class_id`, `username`, `participant_no`). Mengembalikan `{ ok, profile }` atau `{ ok: false, error }`. Kata sandi minimal 6 karakter dan di-hash oleh database. |

Fungsi internal `_cbt_finalize_attempt`, `_cbt_result_payload`, dan `_cbt_attempt_payload` dicabut dari `public`, `anon`, dan `authenticated` sehingga tidak dapat dipanggil langsung dari API.

## 6. Penjaga Integritas di Database

- `guard_cbt_assessment_changes` (`cbt_assessments_guard_changes`): menolak publikasi jika komposisi soal belum 40 dengan 10 per subtopik dan semua pilihan/kunci valid; menolak membuka kembali ujian yang sudah Ditutup; mengunci perubahan konfigurasi setelah status bukan Draft.
- `guard_cbt_assessment_questions` (`cbt_assessment_questions_guard`): pilihan soal hanya boleh diubah saat ujian berstatus Draft dan hanya untuk soal kategori `cbt`.
- `guard_question_changes_for_cbt` (`questions_guard_cbt_published`): soal yang terpasang pada ujian berstatus Dipublikasikan atau Ditutup tidak dapat diubah atau dihapus.
- `guard_profile_role` (`profiles_guard_role`): pengguna terautentikasi tidak dapat mengubah `role` miliknya sendiri.

## 7. RLS Ringkas

- `questions`: siswa hanya membaca `bank_soal` dan `game_kuis`; guru membaca semua; tulis hanya guru.
- `cbt_assessments`: guru hanya mengelola ujian miliknya; siswa hanya membaca ujian berstatus `published` atau `closed` untuk kelasnya.
- `cbt_assessment_questions`: hanya guru pemilik ujian.
- `cbt_attempts`: siswa hanya membaca percobaannya sendiri; guru pemilik ujian membaca semua percobaan ujiannya. Semua penulisan melalui RPC.
- `cbt_answers`: hanya guru pemilik ujian yang dapat membaca langsung; siswa menerima jawaban dan pembahasan melalui RPC hasil.
- `student_scores`: siswa menyisipkan nilainya sendiri selain `cbt`; baris nilai CBT hanya dibuat oleh RPC finalisasi.
- `profiles`: siswa hanya membaca profilnya sendiri; guru membaca profil siswa di kelasnya. Pembuatan akun siswa oleh guru hanya melalui RPC `guru_tambah_siswa` (`security definer`), yang memeriksa kepemilikan kelas dengan `auth.uid()` sebelum menulis ke `auth.users`, `auth.identities`, dan `profiles`. RPC ini hanya diberikan kepada peran `authenticated`.

## 8. Seed Soal

Migrasi 003 menyisipkan 80 soal Bahasa Indonesia untuk IPAS Kelas V dengan tingkat kesulitan bervariasi, empat pilihan A sampai D, satu kunci, dan pembahasan. Soal seed tidak memiliki `created_by` sehingga dapat dikelola atau dihapus oleh guru melalui aplikasi.

Untuk memeriksa hasil seed setelah migrasi dijalankan:

```sql
select category, sub_topic, count(*) as jumlah
from public.questions
where category in ('bank_soal', 'cbt')
group by category, sub_topic
order by category, sub_topic;
```

Hasil yang diharapkan: 8 baris, masing-masing berjumlah 10 soal.

## 9. Verifikasi Setelah Migrasi

```sql
-- Tabel CBT harus ada
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('cbt_assessments', 'cbt_assessment_questions', 'cbt_attempts', 'cbt_answers')
order by table_name;

-- RPC publik harus terdaftar
select proname
from pg_proc
where pronamespace = 'public'::regnamespace
  and proname like 'cbt_%'
order by proname;

-- Kolom dan RPC akun siswa (migrasi 004)
select column_name
from information_schema.columns
where table_schema = 'public'
  and table_name = 'profiles'
  and column_name in ('username', 'participant_no')
order by column_name;

select proname
from pg_proc
where pronamespace = 'public'::regnamespace
  and proname = 'guru_tambah_siswa';
```

Setelah migrasi berhasil, uji alur di aplikasi:

1. Masuk sebagai guru, buka menu **Manajemen Soal CBT** untuk melihat 40 soal CBT hasil seed.
2. Buka **Manajemen Ujian CBT**, buat ujian untuk kelas, pilih 10 soal per subtopik, simpan Draft, lalu publikasikan.
3. Masuk sebagai siswa di kelas tersebut, buka **Ujian CBT**, kerjakan, muat ulang halaman untuk menguji resume, lalu kumpulkan dan periksa nilai serta status kelulusan.
4. Kembali sebagai guru, buka **Hasil Ujian** untuk melihat statistik (termasuk median dan std. deviasi), histogram distribusi nilai, donut ketuntasan, riwayat percobaan, analisis butir soal, detail jawaban, dan ekspor CSV atau Excel.
5. Buka **Kelas**, tekan **Tambah Akun Siswa Baru**, isi nama lengkap, username, kata sandi, kelas, dan nomor peserta. Keluar lalu masuk lagi memakai username dan kata sandi siswa tersebut.

## 10. Berkas Lama

- `schema.sql`, `rls.sql`, dan `learning_analytics.sql` tetap menjadi fondasi skema dasar. Isinya belum memasukkan tabel CBT maupun kolom username; gunakan empat berkas di folder `migrations/` untuk fitur Bank Soal, CBT, dan akun siswa.
- Folder `supabase/.temp/` hanya cache sementara Supabase CLI dan tidak perlu di-commit.
