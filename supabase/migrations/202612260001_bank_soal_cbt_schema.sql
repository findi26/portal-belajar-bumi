-- Migrasi 1/3: Skema Bank Soal dan CBT
-- Jalankan di Supabase SQL Editor, lalu lanjutkan file 002 (RPC) dan 003 (seed soal).
-- Bersifat idempoten: aman dijalankan ulang.

create extension if not exists "pgcrypto";

-- 1. Perluas kategori soal: bank_soal, game_kuis, cbt
alter table public.questions drop constraint if exists questions_category_check;
alter table public.questions
  add constraint questions_category_check
  check (category in ('bank_soal', 'game_kuis', 'cbt'));

-- 2. Perluas jenis aktivitas nilai: tambah cbt
alter table public.student_scores drop constraint if exists student_scores_activity_type_check;
alter table public.student_scores
  add constraint student_scores_activity_type_check
  check (activity_type in ('game_petualangan', 'bank_soal', 'simulasi_drag_drop', 'cbt'));

-- 3. Tabel ujian CBT
create table if not exists public.cbt_assessments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 3),
  description text,
  start_at timestamptz not null,
  end_at timestamptz not null,
  duration_minutes integer not null default 60 check (duration_minutes between 5 and 300),
  max_attempts integer not null default 1 check (max_attempts between 1 and 10),
  kkm integer not null default 75 check (kkm between 0 and 100),
  shuffle_questions boolean not null default true,
  shuffle_options boolean not null default true,
  show_explanation boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  published_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cbt_assessments_time_check check (end_at > start_at)
);

-- 4. Soal yang dipilih untuk setiap ujian CBT
create table if not exists public.cbt_assessment_questions (
  assessment_id uuid not null references public.cbt_assessments(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete restrict,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (assessment_id, question_id)
);

-- 5. Riwayat pengerjaan CBT per siswa
create table if not exists public.cbt_attempts (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.cbt_assessments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  class_id uuid references public.classes(id) on delete set null,
  attempt_number integer not null default 1 check (attempt_number >= 1),
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted')),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  last_saved_at timestamptz,
  score integer,
  correct_count integer,
  total_questions integer,
  passed boolean,
  question_order jsonb not null default '[]'::jsonb,
  option_orders jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (assessment_id, student_id, attempt_number)
);

-- 6. Jawaban siswa per soal dalam satu percobaan CBT
create table if not exists public.cbt_answers (
  attempt_id uuid not null references public.cbt_attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete restrict,
  selected_answer text check (selected_answer is null or selected_answer in ('A', 'B', 'C', 'D')),
  is_correct boolean,
  is_flagged boolean not null default false,
  answered_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (attempt_id, question_id)
);

-- 7. Hubungkan nilai CBT ke student_scores secara idempoten
alter table public.student_scores
  add column if not exists cbt_attempt_id uuid references public.cbt_attempts(id) on delete set null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'student_scores_cbt_attempt_unique'
  ) then
    alter table public.student_scores
      add constraint student_scores_cbt_attempt_unique unique (cbt_attempt_id);
  end if;
end $$;

-- 8. Indeks pendukung
create index if not exists questions_category_subtopic_idx
  on public.questions (category, sub_topic);
create index if not exists cbt_assessments_teacher_idx
  on public.cbt_assessments (teacher_id, created_at desc);
create index if not exists cbt_assessments_class_status_idx
  on public.cbt_assessments (class_id, status);
create index if not exists cbt_assessment_questions_question_idx
  on public.cbt_assessment_questions (question_id);
create index if not exists cbt_attempts_assessment_idx
  on public.cbt_attempts (assessment_id, student_id);
create index if not exists cbt_attempts_student_idx
  on public.cbt_attempts (student_id, created_at desc);
create index if not exists cbt_answers_attempt_idx
  on public.cbt_answers (attempt_id);
create index if not exists student_scores_activity_idx
  on public.student_scores (activity_type, completed_at desc);

-- 9. Trigger updated_at untuk cbt_assessments
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists cbt_assessments_set_updated_at on public.cbt_assessments;
create trigger cbt_assessments_set_updated_at
  before update on public.cbt_assessments
  for each row execute function public.set_updated_at();

-- 10. Normalisasi subtopik lama khusus bank_soal dan cbt (game_kuis tidak diubah)
update public.questions
set sub_topic = case sub_topic
  when 'Susunan Lapisan Bumi' then 'Pengertian dan Susunan Lapisan Bumi'
  when 'Karakteristik Lapisan' then 'Karakteristik Tiap Lapisan Bumi'
  when 'Pergerakan Mantel & Lempeng' then 'Pergerakan Material Mantel dan Lempeng Bumi'
  when 'Mengidentifikasi dan Mengurutkan Struktur Bumi' then 'Mengidentifikasi dan Mengurutkan Struktur Bumi'
  else 'Pengertian dan Susunan Lapisan Bumi'
end
where category in ('bank_soal', 'cbt')
  and sub_topic not in (
    'Pengertian dan Susunan Lapisan Bumi',
    'Karakteristik Tiap Lapisan Bumi',
    'Pergerakan Material Mantel dan Lempeng Bumi',
    'Mengidentifikasi dan Mengurutkan Struktur Bumi'
  );

-- 11. Trigger: subtopik bank_soal dan cbt wajib memakai empat subtopik kanonik
create or replace function public.validate_question_subtopic()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.category in ('bank_soal', 'cbt')
     and new.sub_topic not in (
       'Pengertian dan Susunan Lapisan Bumi',
       'Karakteristik Tiap Lapisan Bumi',
       'Pergerakan Material Mantel dan Lempeng Bumi',
       'Mengidentifikasi dan Mengurutkan Struktur Bumi'
     ) then
    raise exception 'Subtopik soal tidak sesuai kurikulum. Gunakan salah satu dari empat subtopik standar.';
  end if;
  return new;
end;
$$;

drop trigger if exists questions_validate_subtopic on public.questions;
create trigger questions_validate_subtopic
  before insert or update of category, sub_topic on public.questions
  for each row execute function public.validate_question_subtopic();

-- 12. Trigger: pengguna tidak dapat mengubah role miliknya sendiri dari aplikasi
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and new.role is distinct from old.role then
    raise exception 'Peran pengguna tidak dapat diubah dari aplikasi.';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_role on public.profiles;
create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

-- 13. Helper peran (security definer agar tidak terjadi rekursi RLS profiles)
create or replace function public.is_guru()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'guru'
  );
$$;

revoke all on function public.is_guru() from public;
grant execute on function public.is_guru() to authenticated;

-- 14. Aktifkan RLS semua tabel CBT
alter table public.cbt_assessments enable row level security;
alter table public.cbt_assessment_questions enable row level security;
alter table public.cbt_attempts enable row level security;
alter table public.cbt_answers enable row level security;

-- 15. RLS questions: siswa hanya boleh membaca bank_soal dan game_kuis.
-- Soal kategori cbt tidak pernah dikirim langsung ke browser siswa.
drop policy if exists "questions_authenticated_select" on public.questions;
drop policy if exists "questions_teacher_select" on public.questions;
create policy "questions_teacher_select"
on public.questions for select
to authenticated
using (public.is_guru());

drop policy if exists "questions_student_select_practice" on public.questions;
create policy "questions_student_select_practice"
on public.questions for select
to authenticated
using (category in ('bank_soal', 'game_kuis'));

drop policy if exists "questions_teacher_insert" on public.questions;
create policy "questions_teacher_insert"
on public.questions for insert
to authenticated
with check (public.is_guru());

drop policy if exists "questions_teacher_update" on public.questions;
create policy "questions_teacher_update"
on public.questions for update
to authenticated
using (public.is_guru())
with check (public.is_guru());

drop policy if exists "questions_teacher_delete" on public.questions;
create policy "questions_teacher_delete"
on public.questions for delete
to authenticated
using (public.is_guru());

-- 16. RLS student_scores: siswa tidak boleh memalsukan nilai cbt
drop policy if exists "scores_student_insert_own" on public.student_scores;
create policy "scores_student_insert_own"
on public.student_scores for insert
to authenticated
with check (student_id = auth.uid() and activity_type <> 'cbt');

-- 17. RLS cbt_assessments
drop policy if exists "cbt_assessments_teacher_select" on public.cbt_assessments;
create policy "cbt_assessments_teacher_select"
on public.cbt_assessments for select
to authenticated
using (teacher_id = auth.uid() and public.is_guru());

drop policy if exists "cbt_assessments_teacher_insert" on public.cbt_assessments;
create policy "cbt_assessments_teacher_insert"
on public.cbt_assessments for insert
to authenticated
with check (teacher_id = auth.uid() and public.is_guru());

drop policy if exists "cbt_assessments_teacher_update" on public.cbt_assessments;
create policy "cbt_assessments_teacher_update"
on public.cbt_assessments for update
to authenticated
using (teacher_id = auth.uid() and public.is_guru())
with check (teacher_id = auth.uid() and public.is_guru());

drop policy if exists "cbt_assessments_teacher_delete" on public.cbt_assessments;
create policy "cbt_assessments_teacher_delete"
on public.cbt_assessments for delete
to authenticated
using (teacher_id = auth.uid() and public.is_guru());

drop policy if exists "cbt_assessments_student_select_class" on public.cbt_assessments;
create policy "cbt_assessments_student_select_class"
on public.cbt_assessments for select
to authenticated
using (
  status in ('published', 'closed')
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'siswa' and p.class_id = cbt_assessments.class_id
  )
);

-- 18. RLS cbt_assessment_questions (hanya guru pemilik ujian)
drop policy if exists "cbt_assessment_questions_teacher_all" on public.cbt_assessment_questions;
create policy "cbt_assessment_questions_teacher_all"
on public.cbt_assessment_questions for all
to authenticated
using (
  exists (
    select 1 from public.cbt_assessments a
    where a.id = cbt_assessment_questions.assessment_id and a.teacher_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.cbt_assessments a
    where a.id = cbt_assessment_questions.assessment_id and a.teacher_id = auth.uid()
  )
);

-- 19. RLS cbt_attempts: siswa hanya membaca percobaannya sendiri, tulis lewat RPC
drop policy if exists "cbt_attempts_student_select_own" on public.cbt_attempts;
create policy "cbt_attempts_student_select_own"
on public.cbt_attempts for select
to authenticated
using (student_id = auth.uid());

drop policy if exists "cbt_attempts_teacher_select" on public.cbt_attempts;
create policy "cbt_attempts_teacher_select"
on public.cbt_attempts for select
to authenticated
using (
  exists (
    select 1 from public.cbt_assessments a
    where a.id = cbt_attempts.assessment_id and a.teacher_id = auth.uid()
  )
);

-- 20. RLS cbt_answers: hanya guru pemilik ujian. Siswa membaca lewat RPC hasil.
drop policy if exists "cbt_answers_teacher_select" on public.cbt_answers;
create policy "cbt_answers_teacher_select"
on public.cbt_answers for select
to authenticated
using (
  exists (
    select 1
    from public.cbt_attempts t
    join public.cbt_assessments a on a.id = t.assessment_id
    where t.id = cbt_answers.attempt_id and a.teacher_id = auth.uid()
  )
);
