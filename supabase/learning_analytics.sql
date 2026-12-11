-- Learning Analytics untuk Portal Belajar Bumi
-- Jalankan berkas ini di Supabase SQL Editor.
-- Bersifat idempoten, aman dijalankan ulang.

create extension if not exists "pgcrypto";

-- 1. Tabel aktivitas belajar siswa (append-only)
create table if not exists public.learning_events (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  event_type text not null check (event_type in ('login', 'material_view', 'time_spent', 'assessment', 'completion')),
  resource text,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  metadata jsonb,
  created_at timestamptz not null default now()
);

-- 2. Indeks untuk kueri analitik guru
create index if not exists learning_events_student_idx
  on public.learning_events (student_id, created_at desc);

create index if not exists learning_events_type_idx
  on public.learning_events (event_type, created_at desc);

create index if not exists learning_events_resource_idx
  on public.learning_events (resource);

-- 3. Aktifkan Row Level Security
alter table public.learning_events enable row level security;

-- 4. Siswa hanya boleh mencatat aktivitasnya sendiri
drop policy if exists "events_student_insert_own" on public.learning_events;
create policy "events_student_insert_own"
on public.learning_events for insert
to authenticated
with check (student_id = auth.uid());

-- 5. Siswa boleh membaca aktivitasnya sendiri
drop policy if exists "events_student_select_own" on public.learning_events;
create policy "events_student_select_own"
on public.learning_events for select
to authenticated
using (student_id = auth.uid());

-- 6. Guru boleh membaca aktivitas siswa di kelas miliknya
drop policy if exists "events_teacher_select_class" on public.learning_events;
create policy "events_teacher_select_class"
on public.learning_events for select
to authenticated
using (
  exists (
    select 1
    from public.profiles s
    join public.classes c on c.id = s.class_id
    where s.id = learning_events.student_id
      and c.teacher_id = auth.uid()
  )
);

-- Tabel ini append-only: tidak ada policy update atau delete untuk pengguna biasa.
-- Dengan begitu riwayat aktivitas tidak dapat diubah dari sisi aplikasi.
