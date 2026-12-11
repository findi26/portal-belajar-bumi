-- Skema database Supabase untuk Portal Belajar Bumi
-- Jalankan di SQL Editor Supabase.

create extension if not exists "pgcrypto";

-- 1. Tabel profil pengguna
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null check (role in ('siswa', 'guru')),
  class_id uuid,
  created_at timestamptz not null default now()
);

-- 2. Tabel kelas
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  class_name text not null,
  class_code text not null unique,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Tambahkan FK class_id setelah tabel classes ada
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_class_id_fkey'
  ) then
    alter table public.profiles
      add constraint profiles_class_id_fkey
      foreign key (class_id) references public.classes(id) on delete set null;
  end if;
end $$;

-- 3. Tabel soal (bank soal dan soal game)
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('bank_soal', 'game_kuis')),
  sub_topic text not null,
  question_text text not null,
  options jsonb not null,
  correct_answer text not null check (correct_answer in ('A', 'B', 'C', 'D')),
  explanation text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. Tabel nilai siswa
create table if not exists public.student_scores (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  activity_type text not null check (activity_type in ('game_petualangan', 'bank_soal', 'simulasi_drag_drop')),
  score integer not null,
  max_score integer not null,
  details jsonb,
  completed_at timestamptz not null default now()
);

-- 5. Tabel aktivitas belajar siswa untuk Learning Analytics (append-only)
create table if not exists public.learning_events (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  event_type text not null check (event_type in ('login', 'material_view', 'time_spent', 'assessment', 'completion')),
  resource text,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists learning_events_student_idx
  on public.learning_events (student_id, created_at desc);

create index if not exists learning_events_type_idx
  on public.learning_events (event_type, created_at desc);

create index if not exists learning_events_resource_idx
  on public.learning_events (resource);

-- Catatan RLS (wajib diaktifkan saat deployment):
-- alter table public.profiles enable row level security;
-- alter table public.classes enable row level security;
-- alter table public.questions enable row level security;
-- alter table public.student_scores enable row level security;
-- alter table public.learning_events enable row level security;
--
-- Kebijakan dasar yang disarankan:
-- profiles: user dapat select/update profil sendiri; guru dapat select profil siswa di kelas miliknya.
-- classes: guru dapat insert/select/update/delete kelas miliknya; siswa dapat select kelas yang terhubung.
-- questions: guru dapat CRUD soal; siswa (authenticated) dapat select.
-- student_scores: siswa dapat insert/select nilainya sendiri; guru dapat select nilai siswa di kelasnya.
-- learning_events: siswa dapat insert/select aktivitasnya sendiri; guru dapat select aktivitas siswa di kelasnya.
