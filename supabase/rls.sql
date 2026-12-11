-- RLS policy dasar untuk demo Portal Belajar Bumi
-- Jalankan setelah schema.sql di Supabase SQL Editor.

alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.questions enable row level security;
alter table public.student_scores enable row level security;
alter table public.learning_events enable row level security;

-- PROFILES
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
on public.profiles for select
to authenticated
using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
on public.profiles for insert
to authenticated
with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
on public.profiles for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

-- Guru dapat melihat profil siswa di kelas miliknya
drop policy if exists "profiles_teacher_select_students" on public.profiles;
create policy "profiles_teacher_select_students"
on public.profiles for select
to authenticated
using (
  exists (
    select 1 from public.classes c
    where c.id = profiles.class_id
      and c.teacher_id = auth.uid()
  )
);

-- CLASSES
drop policy if exists "classes_teacher_all" on public.classes;
create policy "classes_teacher_all"
on public.classes for all
to authenticated
using (teacher_id = auth.uid())
with check (teacher_id = auth.uid());

-- Perlu bisa membaca kelas (termasuk saat daftar siswa sebelum session penuh terbentuk)
drop policy if exists "classes_read_all" on public.classes;
create policy "classes_read_all"
on public.classes for select
to anon, authenticated
using (true);

-- QUESTIONS
drop policy if exists "questions_authenticated_select" on public.questions;
create policy "questions_authenticated_select"
on public.questions for select
to authenticated
using (true);

drop policy if exists "questions_teacher_insert" on public.questions;
create policy "questions_teacher_insert"
on public.questions for insert
to authenticated
with check (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'guru')
);

drop policy if exists "questions_teacher_update" on public.questions;
create policy "questions_teacher_update"
on public.questions for update
to authenticated
using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'guru')
)
with check (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'guru')
);

drop policy if exists "questions_teacher_delete" on public.questions;
create policy "questions_teacher_delete"
on public.questions for delete
to authenticated
using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'guru')
);

-- STUDENT SCORES
drop policy if exists "scores_student_insert_own" on public.student_scores;
create policy "scores_student_insert_own"
on public.student_scores for insert
to authenticated
with check (student_id = auth.uid());

drop policy if exists "scores_student_select_own" on public.student_scores;
create policy "scores_student_select_own"
on public.student_scores for select
to authenticated
using (student_id = auth.uid());

-- Guru dapat melihat nilai siswa di kelas miliknya
drop policy if exists "scores_teacher_select_class" on public.student_scores;
create policy "scores_teacher_select_class"
on public.student_scores for select
to authenticated
using (
  exists (
    select 1
    from public.profiles s
    join public.classes c on c.id = s.class_id
    where s.id = student_scores.student_id
      and c.teacher_id = auth.uid()
  )
);

-- LEARNING EVENTS (aktivitas belajar siswa)
drop policy if exists "events_student_insert_own" on public.learning_events;
create policy "events_student_insert_own"
on public.learning_events for insert
to authenticated
with check (student_id = auth.uid());

drop policy if exists "events_student_select_own" on public.learning_events;
create policy "events_student_select_own"
on public.learning_events for select
to authenticated
using (student_id = auth.uid());

-- Guru dapat melihat aktivitas siswa di kelas miliknya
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
