-- Migrasi 2/3: RPC aman untuk CBT (security definer)
-- Semua penilaian, kepemilikan percobaan, batas percobaan, keanggotaan kelas,
-- publikasi, dan tenggat divalidasi di database memakai auth.uid().
-- Kunci jawaban soal cbt tidak pernah dikirim ke siswa saat ujian berlangsung.

create or replace function public._cbt_finalize_attempt(p_attempt_id uuid, p_auto boolean default false)
returns public.cbt_attempts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_attempt public.cbt_attempts%rowtype;
  v_assessment public.cbt_assessments%rowtype;
  v_total integer := 0;
  v_correct integer := 0;
  v_score integer := 0;
  v_passed boolean := false;
begin
  select * into v_attempt from public.cbt_attempts where id = p_attempt_id for update;
  if not found then
    return null;
  end if;
  if v_attempt.status <> 'in_progress' then
    return v_attempt;
  end if;

  select * into v_assessment from public.cbt_assessments where id = v_attempt.assessment_id;
  v_total := coalesce(jsonb_array_length(v_attempt.question_order), 0);

  update public.cbt_answers a
  set is_correct = (a.selected_answer is not null and a.selected_answer = q.correct_answer),
      updated_at = now()
  from public.questions q
  where q.id = a.question_id and a.attempt_id = v_attempt.id;

  select count(*) into v_correct
  from public.cbt_answers a
  join public.questions q on q.id = a.question_id
  where a.attempt_id = v_attempt.id
    and a.selected_answer is not null
    and a.selected_answer = q.correct_answer;

  if v_total > 0 then
    v_score := round((v_correct::numeric / v_total::numeric) * 100)::integer;
  end if;
  v_passed := v_score >= coalesce(v_assessment.kkm, 75);

  update public.cbt_attempts
  set status = 'submitted',
      submitted_at = coalesce(submitted_at, now()),
      last_saved_at = now(),
      score = v_score,
      correct_count = v_correct,
      total_questions = v_total,
      passed = v_passed
  where id = v_attempt.id
  returning * into v_attempt;

  insert into public.student_scores
    (student_id, activity_type, score, max_score, details, completed_at, cbt_attempt_id)
  values (
    v_attempt.student_id,
    'cbt',
    v_score,
    100,
    jsonb_build_object(
      'assessment_id', v_assessment.id,
      'title', v_assessment.title,
      'kkm', v_assessment.kkm,
      'correct_count', v_correct,
      'total_questions', v_total,
      'passed', v_passed,
      'attempt_number', v_attempt.attempt_number,
      'auto_submitted', p_auto
    ),
    now(),
    v_attempt.id
  )
  on conflict (cbt_attempt_id) do nothing;

  return v_attempt;
end;
$$;

revoke all on function public._cbt_finalize_attempt(uuid, boolean) from public;
revoke all on function public._cbt_finalize_attempt(uuid, boolean) from anon;
revoke all on function public._cbt_finalize_attempt(uuid, boolean) from authenticated;

create or replace function public._cbt_result_payload(p_attempt_id uuid, p_for_teacher boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_attempt public.cbt_attempts%rowtype;
  v_assessment public.cbt_assessments%rowtype;
  v_student_name text;
  v_can_review boolean := false;
  v_review jsonb := null;
begin
  select * into v_attempt from public.cbt_attempts where id = p_attempt_id;
  if not found then return null; end if;
  select * into v_assessment from public.cbt_assessments where id = v_attempt.assessment_id;
  select full_name into v_student_name from public.profiles where id = v_attempt.student_id;
  v_can_review := p_for_teacher or coalesce(v_assessment.show_explanation, false);

  if v_can_review then
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', q.id,
      'number', t.ord,
      'sub_topic', q.sub_topic,
      'question_text', q.question_text,
      'options', q.options,
      'option_order', coalesce(v_attempt.option_orders -> q.id::text, '["A","B","C","D"]'::jsonb),
      'selected_answer', a.selected_answer,
      'correct_answer', q.correct_answer,
      'explanation', q.explanation,
      'is_correct', coalesce(a.selected_answer is not null and a.selected_answer = q.correct_answer, false),
      'is_flagged', coalesce(a.is_flagged, false)
    ) order by t.ord), '[]'::jsonb)
    into v_review
    from jsonb_array_elements_text(v_attempt.question_order) with ordinality as t(qid, ord)
    join public.questions q on q.id::text = t.qid
    left join public.cbt_answers a on a.attempt_id = v_attempt.id and a.question_id = q.id;
  end if;

  return jsonb_build_object(
    'attempt_id', v_attempt.id,
    'assessment_id', v_assessment.id,
    'title', v_assessment.title,
    'student_name', v_student_name,
    'status', v_attempt.status,
    'attempt_number', v_attempt.attempt_number,
    'max_attempts', v_assessment.max_attempts,
    'score', v_attempt.score,
    'kkm', v_assessment.kkm,
    'passed', v_attempt.passed,
    'correct_count', v_attempt.correct_count,
    'total_questions', v_attempt.total_questions,
    'started_at', v_attempt.started_at,
    'submitted_at', v_attempt.submitted_at,
    'show_explanation', coalesce(v_assessment.show_explanation, false),
    'class_name', (select c.class_name from public.classes c where c.id = v_assessment.class_id),
    'can_review', v_can_review,
    'review', case when v_can_review then coalesce(v_review, '[]'::jsonb) else null end
  );
end;
$$;

create or replace function public._cbt_attempt_payload(p_attempt_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_attempt public.cbt_attempts%rowtype;
  v_assessment public.cbt_assessments%rowtype;
  v_questions jsonb := '[]'::jsonb;
  v_answers jsonb := '{}'::jsonb;
begin
  select * into v_attempt from public.cbt_attempts where id = p_attempt_id;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_found', 'error', 'Percobaan ujian tidak ditemukan.');
  end if;
  select * into v_assessment from public.cbt_assessments where id = v_attempt.assessment_id;

  if v_attempt.status = 'in_progress' then
    -- Sengaja tidak mengambil correct_answer maupun explanation.
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', q.id,
      'number', t.ord,
      'sub_topic', q.sub_topic,
      'question_text', q.question_text,
      'options', q.options,
      'option_order', coalesce(v_attempt.option_orders -> q.id::text, '["A","B","C","D"]'::jsonb)
    ) order by t.ord), '[]'::jsonb)
    into v_questions
    from jsonb_array_elements_text(v_attempt.question_order) with ordinality as t(qid, ord)
    join public.questions q on q.id::text = t.qid;

    select coalesce(jsonb_object_agg(
      a.question_id::text,
      jsonb_build_object('selected_answer', a.selected_answer, 'is_flagged', a.is_flagged)
    ), '{}'::jsonb)
    into v_answers
    from public.cbt_answers a
    where a.attempt_id = v_attempt.id;
  end if;

  return jsonb_build_object(
    'ok', true,
    'attempt', jsonb_build_object(
      'id', v_attempt.id,
      'assessment_id', v_attempt.assessment_id,
      'status', v_attempt.status,
      'attempt_number', v_attempt.attempt_number,
      'max_attempts', v_assessment.max_attempts,
      'started_at', v_attempt.started_at,
      'expires_at', v_attempt.expires_at,
      'submitted_at', v_attempt.submitted_at,
      'last_saved_at', v_attempt.last_saved_at,
      'remaining_seconds', greatest(0, floor(extract(epoch from (v_attempt.expires_at - now())))::integer),
      'total_questions', coalesce(jsonb_array_length(v_attempt.question_order), 0),
      'score', v_attempt.score,
      'passed', v_attempt.passed,
      'kkm', v_assessment.kkm
    ),
    'assessment', jsonb_build_object(
      'id', v_assessment.id,
      'title', v_assessment.title,
      'description', v_assessment.description,
      'duration_minutes', v_assessment.duration_minutes,
      'kkm', v_assessment.kkm,
      'show_explanation', coalesce(v_assessment.show_explanation, false),
      'start_at', v_assessment.start_at,
      'end_at', v_assessment.end_at,
      'class_id', v_assessment.class_id
    ),
    'questions', coalesce(v_questions, '[]'::jsonb),
    'answers', coalesce(v_answers, '{}'::jsonb)
  );
end;
$$;

revoke all on function public._cbt_attempt_payload(uuid) from public;
revoke all on function public._cbt_attempt_payload(uuid) from anon;
revoke all on function public._cbt_attempt_payload(uuid) from authenticated;
revoke all on function public._cbt_result_payload(uuid, boolean) from public;
revoke all on function public._cbt_result_payload(uuid, boolean) from anon;
revoke all on function public._cbt_result_payload(uuid, boolean) from authenticated;

create or replace function public.cbt_start_attempt(p_assessment_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_assessment public.cbt_assessments%rowtype;
  v_attempt public.cbt_attempts%rowtype;
  v_count integer := 0;
  v_order jsonb := '[]'::jsonb;
  v_option_orders jsonb := '{}'::jsonb;
  v_expires timestamptz;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'unauthenticated', 'error', 'Sesi tidak ditemukan. Silakan masuk kembali.');
  end if;
  select * into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.role <> 'siswa' then
    return jsonb_build_object('ok', false, 'code', 'forbidden', 'error', 'Hanya siswa yang dapat mengerjakan ujian CBT.');
  end if;
  select * into v_assessment from public.cbt_assessments where id = p_assessment_id;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_found', 'error', 'Ujian tidak ditemukan.');
  end if;
  if v_assessment.status <> 'published' then
    return jsonb_build_object('ok', false, 'code', 'not_published', 'error', 'Ujian belum dipublikasikan atau sudah ditutup.');
  end if;
  if v_profile.class_id is null or v_profile.class_id <> v_assessment.class_id then
    return jsonb_build_object('ok', false, 'code', 'class_mismatch', 'error', 'Ujian ini hanya untuk siswa di kelas yang ditentukan.');
  end if;
  if now() < v_assessment.start_at then
    return jsonb_build_object('ok', false, 'code', 'not_started', 'error', 'Ujian belum dimulai.');
  end if;
  if now() > v_assessment.end_at then
    return jsonb_build_object('ok', false, 'code', 'ended', 'error', 'Waktu ujian sudah berakhir.');
  end if;

  select * into v_attempt from public.cbt_attempts
  where assessment_id = p_assessment_id and student_id = v_uid and status = 'in_progress'
  order by attempt_number desc
  limit 1
  for update;
  if found then
    if v_attempt.expires_at <= now() then
      perform public._cbt_finalize_attempt(v_attempt.id, true);
      return jsonb_build_object('ok', false, 'code', 'expired', 'attempt_id', v_attempt.id, 'error', 'Waktu ujian telah habis. Jawabanmu sudah dikumpulkan otomatis.');
    end if;
    return public._cbt_attempt_payload(v_attempt.id);
  end if;

  select count(*) into v_count
  from public.cbt_attempts
  where assessment_id = p_assessment_id and student_id = v_uid;
  if v_count >= v_assessment.max_attempts then
    return jsonb_build_object('ok', false, 'code', 'no_attempts', 'error', 'Kesempatan mengerjakan ujian ini sudah habis.');
  end if;

  if v_assessment.shuffle_questions then
    select coalesce(jsonb_agg(x.id), '[]'::jsonb) into v_order from (
      select q.id
      from public.cbt_assessment_questions aq
      join public.questions q on q.id = aq.question_id
      where aq.assessment_id = v_assessment.id and q.category = 'cbt'
      order by random()
    ) x;
  else
    select coalesce(jsonb_agg(x.id), '[]'::jsonb) into v_order from (
      select q.id
      from public.cbt_assessment_questions aq
      join public.questions q on q.id = aq.question_id
      where aq.assessment_id = v_assessment.id and q.category = 'cbt'
      order by aq.position asc, q.created_at asc
    ) x;
  end if;
  if jsonb_array_length(v_order) = 0 then
    return jsonb_build_object('ok', false, 'code', 'no_questions', 'error', 'Ujian belum memiliki soal.');
  end if;

  if v_assessment.shuffle_options then
    select coalesce(jsonb_object_agg(y.qid, y.opts), '{}'::jsonb) into v_option_orders from (
      select q.id::text as qid,
             (select jsonb_agg(k) from (select k from unnest(array['A','B','C','D']) as k order by random()) s) as opts
      from public.questions q
      where q.id in (select e::uuid from jsonb_array_elements_text(v_order) as e)
    ) y;
  else
    select coalesce(jsonb_object_agg(q.id::text, '["A","B","C","D"]'::jsonb), '{}'::jsonb) into v_option_orders
    from public.questions q
    where q.id in (select e::uuid from jsonb_array_elements_text(v_order) as e);
  end if;

  v_expires := least(now() + make_interval(mins => v_assessment.duration_minutes), v_assessment.end_at);

  insert into public.cbt_attempts
    (assessment_id, student_id, class_id, attempt_number, status, started_at, expires_at, question_order, option_orders)
  values
    (v_assessment.id, v_uid, v_assessment.class_id, v_count + 1, 'in_progress', now(), v_expires, v_order, v_option_orders)
  returning * into v_attempt;

  return public._cbt_attempt_payload(v_attempt.id);
end;
$$;

create or replace function public.cbt_get_attempt(p_attempt_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_attempt public.cbt_attempts%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'unauthenticated', 'error', 'Sesi tidak ditemukan.');
  end if;
  select * into v_attempt from public.cbt_attempts where id = p_attempt_id for update;
  if not found or v_attempt.student_id <> v_uid then
    return jsonb_build_object('ok', false, 'code', 'not_found', 'error', 'Percobaan ujian tidak ditemukan.');
  end if;
  if v_attempt.status = 'in_progress' and v_attempt.expires_at <= now() then
    perform public._cbt_finalize_attempt(v_attempt.id, true);
  end if;
  return public._cbt_attempt_payload(v_attempt.id);
end;
$$;

create or replace function public.cbt_save_answer(
  p_attempt_id uuid,
  p_question_id uuid,
  p_selected_answer text,
  p_is_flagged boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_attempt public.cbt_attempts%rowtype;
  v_options jsonb;
  v_remaining integer := 0;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'unauthenticated', 'error', 'Sesi tidak ditemukan.');
  end if;
  select * into v_attempt from public.cbt_attempts where id = p_attempt_id for update;
  if not found or v_attempt.student_id <> v_uid then
    return jsonb_build_object('ok', false, 'code', 'not_found', 'error', 'Percobaan ujian tidak ditemukan.');
  end if;
  if v_attempt.status <> 'in_progress' then
    return jsonb_build_object('ok', false, 'code', 'locked', 'error', 'Jawaban sudah dikunci karena ujian telah selesai.');
  end if;
  if v_attempt.expires_at <= now() then
    perform public._cbt_finalize_attempt(v_attempt.id, true);
    return jsonb_build_object('ok', false, 'code', 'expired', 'attempt_id', v_attempt.id, 'error', 'Waktu ujian telah habis. Jawabanmu sudah dikumpulkan otomatis.');
  end if;
  if not (v_attempt.question_order ? p_question_id::text) then
    return jsonb_build_object('ok', false, 'code', 'invalid_question', 'error', 'Soal tidak termasuk dalam ujian ini.');
  end if;
  select q.options into v_options from public.questions q where q.id = p_question_id and q.category = 'cbt';
  if not found then
    return jsonb_build_object('ok', false, 'code', 'invalid_question', 'error', 'Soal tidak ditemukan.');
  end if;
  if p_selected_answer is not null then
    if p_selected_answer not in ('A', 'B', 'C', 'D') or coalesce(v_options ->> p_selected_answer, '') = '' then
      return jsonb_build_object('ok', false, 'code', 'invalid_answer', 'error', 'Pilihan jawaban tidak valid.');
    end if;
  end if;

  insert into public.cbt_answers (attempt_id, question_id, selected_answer, is_flagged, answered_at, updated_at)
  values (
    v_attempt.id, p_question_id, p_selected_answer, coalesce(p_is_flagged, false),
    case when p_selected_answer is not null then now() else null end, now()
  )
  on conflict (attempt_id, question_id) do update
    set selected_answer = excluded.selected_answer,
        is_flagged = excluded.is_flagged,
        answered_at = excluded.answered_at,
        updated_at = now();

  update public.cbt_attempts set last_saved_at = now() where id = v_attempt.id;
  v_remaining := greatest(0, floor(extract(epoch from (v_attempt.expires_at - now())))::integer);
  return jsonb_build_object('ok', true, 'saved_at', now(), 'remaining_seconds', v_remaining);
end;
$$;

create or replace function public.cbt_submit_attempt(p_attempt_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_attempt public.cbt_attempts%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'unauthenticated', 'error', 'Sesi tidak ditemukan.');
  end if;
  select * into v_attempt from public.cbt_attempts where id = p_attempt_id for update;
  if not found or v_attempt.student_id <> v_uid then
    return jsonb_build_object('ok', false, 'code', 'not_found', 'error', 'Percobaan ujian tidak ditemukan.');
  end if;
  if v_attempt.status = 'in_progress' then
    perform public._cbt_finalize_attempt(v_attempt.id, now() >= v_attempt.expires_at);
  end if;
  return jsonb_build_object('ok', true, 'result', public._cbt_result_payload(v_attempt.id, false));
end;
$$;

create or replace function public.cbt_get_result(p_attempt_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_attempt public.cbt_attempts%rowtype;
  v_teacher uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'unauthenticated', 'error', 'Sesi tidak ditemukan.');
  end if;
  select * into v_attempt from public.cbt_attempts where id = p_attempt_id;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_found', 'error', 'Hasil ujian tidak ditemukan.');
  end if;
  select teacher_id into v_teacher from public.cbt_assessments where id = v_attempt.assessment_id;

  if v_attempt.student_id = v_uid then
    if v_attempt.status = 'in_progress' then
      if v_attempt.expires_at <= now() then
        perform public._cbt_finalize_attempt(v_attempt.id, true);
      else
        return jsonb_build_object('ok', false, 'code', 'in_progress', 'error', 'Ujian masih berlangsung.');
      end if;
    end if;
    return jsonb_build_object('ok', true, 'result', public._cbt_result_payload(v_attempt.id, false));
  elsif v_teacher = v_uid then
    return jsonb_build_object('ok', true, 'result', public._cbt_result_payload(v_attempt.id, true));
  else
    return jsonb_build_object('ok', false, 'code', 'forbidden', 'error', 'Kamu tidak berhak melihat hasil ujian ini.');
  end if;
end;
$$;

create or replace function public.cbt_validate_assessment(p_assessment_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_assessment public.cbt_assessments%rowtype;
  v_errors jsonb := '[]'::jsonb;
  v_total_attached integer := 0;
  v_total_cbt integer := 0;
  v_non_cbt integer := 0;
  v_invalid integer := 0;
  v_per jsonb := '{}'::jsonb;
  v_sub text;
  v_cnt integer := 0;
  v_subtopics text[] := array[
    'Pengertian dan Susunan Lapisan Bumi',
    'Karakteristik Tiap Lapisan Bumi',
    'Pergerakan Material Mantel dan Lempeng Bumi',
    'Mengidentifikasi dan Mengurutkan Struktur Bumi'
  ];
begin
  if v_uid is null then
    return jsonb_build_object('valid', false, 'errors', jsonb_build_array('Sesi tidak ditemukan.'));
  end if;
  select * into v_assessment from public.cbt_assessments where id = p_assessment_id;
  if not found then
    return jsonb_build_object('valid', false, 'errors', jsonb_build_array('Ujian tidak ditemukan.'));
  end if;
  if v_assessment.teacher_id <> v_uid then
    return jsonb_build_object('valid', false, 'errors', jsonb_build_array('Kamu bukan pemilik ujian ini.'));
  end if;
  if not exists (select 1 from public.classes c where c.id = v_assessment.class_id and c.teacher_id = v_uid) then
    v_errors := v_errors || to_jsonb('Kelas ujian tidak valid atau bukan kelas yang kamu kelola.'::text);
  end if;
  if v_assessment.end_at <= v_assessment.start_at then
    v_errors := v_errors || to_jsonb('Waktu selesai harus setelah waktu mulai.'::text);
  end if;
  if char_length(trim(coalesce(v_assessment.title, ''))) < 3 then
    v_errors := v_errors || to_jsonb('Judul ujian minimal 3 karakter.'::text);
  end if;

  select count(*) into v_total_attached from public.cbt_assessment_questions where assessment_id = p_assessment_id;
  select count(*) into v_non_cbt
    from public.cbt_assessment_questions aq
    join public.questions q on q.id = aq.question_id
    where aq.assessment_id = p_assessment_id and q.category <> 'cbt';
  select count(*) into v_total_cbt
    from public.cbt_assessment_questions aq
    join public.questions q on q.id = aq.question_id
    where aq.assessment_id = p_assessment_id and q.category = 'cbt';

  if v_total_attached <> 40 then
    v_errors := v_errors || to_jsonb(format('Ujian CBT wajib berisi tepat 40 soal. Saat ini terpilih %s soal.', v_total_attached));
  end if;
  if v_non_cbt > 0 then
    v_errors := v_errors || to_jsonb(format('%s soal terpilih bukan kategori cbt. Hapus soal tersebut dari ujian.', v_non_cbt));
  end if;

  foreach v_sub in array v_subtopics loop
    select count(*) into v_cnt
    from public.cbt_assessment_questions aq
    join public.questions q on q.id = aq.question_id
    where aq.assessment_id = p_assessment_id and q.category = 'cbt' and q.sub_topic = v_sub;
    v_per := v_per || jsonb_build_object(v_sub, v_cnt);
    if v_cnt <> 10 then
      v_errors := v_errors || to_jsonb(format('Subtopik "%s" wajib berisi 10 soal. Saat ini %s soal.', v_sub, v_cnt));
    end if;
  end loop;

  select count(*) into v_invalid
  from public.cbt_assessment_questions aq
  join public.questions q on q.id = aq.question_id
  where aq.assessment_id = p_assessment_id
    and (
      q.category = 'cbt' and (
        char_length(trim(coalesce(q.question_text, ''))) = 0
        or jsonb_typeof(q.options) <> 'object'
        or coalesce(trim(q.options->>'A'), '') = ''
        or coalesce(trim(q.options->>'B'), '') = ''
        or coalesce(trim(q.options->>'C'), '') = ''
        or coalesce(trim(q.options->>'D'), '') = ''
        or q.correct_answer not in ('A', 'B', 'C', 'D')
        or coalesce(q.options->>q.correct_answer, '') = ''
      )
    );
  if v_invalid > 0 then
    v_errors := v_errors || to_jsonb(format('%s soal belum lengkap. Pastikan teks soal, pilihan A-D, dan kunci jawaban terisi semua.', v_invalid));
  end if;

  return jsonb_build_object(
    'valid', jsonb_array_length(v_errors) = 0,
    'errors', v_errors,
    'total_attached', v_total_attached,
    'total_cbt', v_total_cbt,
    'per_subtopic', v_per,
    'per_subtopic_required', 10,
    'total_required', 40,
    'invalid_questions', v_invalid
  );
end;
$$;

create or replace function public.cbt_publish_assessment(p_assessment_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_assessment public.cbt_assessments%rowtype;
  v_check jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Sesi tidak ditemukan.');
  end if;
  select * into v_assessment from public.cbt_assessments where id = p_assessment_id for update;
  if not found or v_assessment.teacher_id <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Ujian tidak ditemukan.');
  end if;
  if v_assessment.status = 'closed' then
    return jsonb_build_object('ok', false, 'error', 'Ujian yang sudah ditutup tidak dapat dipublikasikan lagi.');
  end if;
  if v_assessment.status = 'published' then
    return jsonb_build_object('ok', true, 'message', 'Ujian sudah dipublikasikan.');
  end if;
  v_check := public.cbt_validate_assessment(p_assessment_id);
  if not coalesce((v_check->>'valid')::boolean, false) then
    return jsonb_build_object('ok', false, 'error', 'Ujian belum memenuhi syarat publikasi.', 'errors', v_check->'errors', 'validation', v_check);
  end if;
  update public.cbt_assessments
  set status = 'published', published_at = now(), closed_at = null
  where id = p_assessment_id;
  return jsonb_build_object('ok', true, 'message', 'Ujian berhasil dipublikasikan.', 'validation', v_check);
end;
$$;

create or replace function public.cbt_close_assessment(p_assessment_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_assessment public.cbt_assessments%rowtype;
  v_row record;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Sesi tidak ditemukan.');
  end if;
  select * into v_assessment from public.cbt_assessments where id = p_assessment_id for update;
  if not found or v_assessment.teacher_id <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Ujian tidak ditemukan.');
  end if;
  if v_assessment.status = 'closed' then
    return jsonb_build_object('ok', true, 'message', 'Ujian sudah dalam status ditutup.');
  end if;
  if v_assessment.status <> 'published' then
    return jsonb_build_object('ok', false, 'error', 'Hanya ujian berstatus Dipublikasikan yang dapat ditutup.');
  end if;
  for v_row in select id from public.cbt_attempts where assessment_id = p_assessment_id and status = 'in_progress' loop
    perform public._cbt_finalize_attempt(v_row.id, true);
  end loop;
  update public.cbt_assessments set status = 'closed', closed_at = now() where id = p_assessment_id;
  return jsonb_build_object('ok', true, 'message', 'Ujian berhasil ditutup.');
end;
$$;

create or replace function public.cbt_delete_assessment(p_assessment_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_assessment public.cbt_assessments%rowtype;
  v_attempts integer := 0;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Sesi tidak ditemukan.');
  end if;
  select * into v_assessment from public.cbt_assessments where id = p_assessment_id for update;
  if not found or v_assessment.teacher_id <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Ujian tidak ditemukan.');
  end if;
  select count(*) into v_attempts from public.cbt_attempts where assessment_id = p_assessment_id;
  if v_attempts > 0 then
    return jsonb_build_object('ok', false, 'error', 'Ujian yang sudah memiliki riwayat pengerjaan tidak dapat dihapus. Tutup saja ujian ini.');
  end if;
  delete from public.cbt_assessments where id = p_assessment_id;
  return jsonb_build_object('ok', true, 'message', 'Ujian berhasil dihapus.');
end;
$$;

create or replace function public.cbt_teacher_results(p_assessment_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_assessment public.cbt_assessments%rowtype;
  v_attempts jsonb := '[]'::jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Sesi tidak ditemukan.');
  end if;
  select * into v_assessment from public.cbt_assessments where id = p_assessment_id;
  if not found or v_assessment.teacher_id <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Ujian tidak ditemukan.');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', t.id,
    'assessment_id', t.assessment_id,
    'student_id', t.student_id,
    'student_name', coalesce(p.full_name, 'Tanpa nama'),
    'class_name', coalesce(c.class_name, '-'),
    'attempt_number', t.attempt_number,
    'status', t.status,
    'score', t.score,
    'kkm', v_assessment.kkm,
    'passed', t.passed,
    'correct_count', t.correct_count,
    'total_questions', t.total_questions,
    'started_at', t.started_at,
    'submitted_at', t.submitted_at,
    'expires_at', t.expires_at
  ) order by t.submitted_at desc nulls last, t.started_at desc), '[]'::jsonb)
  into v_attempts
  from public.cbt_attempts t
  left join public.profiles p on p.id = t.student_id
  left join public.classes c on c.id = t.class_id
  where t.assessment_id = p_assessment_id;

  return jsonb_build_object(
    'ok', true,
    'assessment', jsonb_build_object(
      'id', v_assessment.id,
      'title', v_assessment.title,
      'class_id', v_assessment.class_id,
      'class_name', (select c.class_name from public.classes c where c.id = v_assessment.class_id),
      'kkm', v_assessment.kkm,
      'status', v_assessment.status,
      'max_attempts', v_assessment.max_attempts,
      'show_explanation', v_assessment.show_explanation,
      'start_at', v_assessment.start_at,
      'end_at', v_assessment.end_at,
      'duration_minutes', v_assessment.duration_minutes
    ),
    'attempts', v_attempts
  );
end;
$$;

-- Penjaga integritas di tingkat database:
-- 1) Publikasi hanya boleh terjadi bila syarat 40 soal (10 per subtopik) terpenuhi,
--    termasuk bila ada upaya memperbarui tabel langsung tanpa RPC.
-- 2) Pengaturan dan soal ujian terkunci setelah ujian dipublikasikan.
create or replace function public.guard_cbt_assessment_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_errors text[] := array[]::text[];
  v_total integer := 0;
  v_non_cbt integer := 0;
  v_invalid integer := 0;
  v_cnt integer := 0;
  v_sub text;
  v_subtopics text[] := array[
    'Pengertian dan Susunan Lapisan Bumi',
    'Karakteristik Tiap Lapisan Bumi',
    'Pergerakan Material Mantel dan Lempeng Bumi',
    'Mengidentifikasi dan Mengurutkan Struktur Bumi'
  ];
begin
  if old.status = 'closed' and new.status <> 'closed' then
    raise exception 'Ujian yang sudah ditutup tidak dapat dibuka kembali.';
  end if;
  if new.status = 'closed' and old.status <> 'published' and old.status <> 'closed' then
    raise exception 'Hanya ujian berstatus Dipublikasikan yang dapat ditutup.';
  end if;

  if old.status <> 'draft' and new.status = old.status then
    if new.title is distinct from old.title
       or new.description is distinct from old.description
       or new.class_id is distinct from old.class_id
       or new.start_at is distinct from old.start_at
       or new.end_at is distinct from old.end_at
       or new.duration_minutes is distinct from old.duration_minutes
       or new.max_attempts is distinct from old.max_attempts
       or new.kkm is distinct from old.kkm
       or new.shuffle_questions is distinct from old.shuffle_questions
       or new.shuffle_options is distinct from old.shuffle_options
       or new.show_explanation is distinct from old.show_explanation
    then
      raise exception 'Pengaturan ujian hanya dapat diubah saat ujian berstatus Draft.';
    end if;
  end if;

  if new.status = 'published' and old.status = 'draft' then
    if not exists (
      select 1 from public.classes c where c.id = new.class_id and c.teacher_id = new.teacher_id
    ) then
      v_errors := array_append(v_errors, 'Kelas ujian tidak valid atau bukan kelas yang dikelola guru.');
    end if;
    if new.end_at <= new.start_at then
      v_errors := array_append(v_errors, 'Waktu selesai harus setelah waktu mulai.');
    end if;

    select count(*) into v_total
    from public.cbt_assessment_questions
    where assessment_id = new.id;
    if v_total <> 40 then
      v_errors := array_append(v_errors, format('Ujian CBT wajib berisi tepat 40 soal (saat ini %s soal).', v_total));
    end if;

    select count(*) into v_non_cbt
    from public.cbt_assessment_questions aq
    join public.questions q on q.id = aq.question_id
    where aq.assessment_id = new.id and q.category <> 'cbt';
    if v_non_cbt > 0 then
      v_errors := array_append(v_errors, format('%s soal bukan kategori CBT.', v_non_cbt));
    end if;

    foreach v_sub in array v_subtopics loop
      select count(*) into v_cnt
      from public.cbt_assessment_questions aq
      join public.questions q on q.id = aq.question_id
      where aq.assessment_id = new.id and q.category = 'cbt' and q.sub_topic = v_sub;
      if v_cnt <> 10 then
        v_errors := array_append(v_errors, format('Subtopik "%s" wajib 10 soal (saat ini %s).', v_sub, v_cnt));
      end if;
    end loop;

    select count(*) into v_invalid
    from public.cbt_assessment_questions aq
    join public.questions q on q.id = aq.question_id
    where aq.assessment_id = new.id
      and q.category = 'cbt'
      and (
        char_length(trim(coalesce(q.question_text, ''))) = 0
        or jsonb_typeof(q.options) <> 'object'
        or coalesce(trim(q.options->>'A'), '') = ''
        or coalesce(trim(q.options->>'B'), '') = ''
        or coalesce(trim(q.options->>'C'), '') = ''
        or coalesce(trim(q.options->>'D'), '') = ''
        or q.correct_answer not in ('A', 'B', 'C', 'D')
        or coalesce(q.options->>q.correct_answer, '') = ''
      );
    if v_invalid > 0 then
      v_errors := array_append(v_errors, format('%s soal belum lengkap pilihan atau kunci jawabannya.', v_invalid));
    end if;

    if array_length(v_errors, 1) > 0 then
      raise exception using
        errcode = 'check_violation',
        message = 'Ujian belum memenuhi syarat publikasi: ' || array_to_string(v_errors, ' ');
    end if;
    new.published_at := coalesce(new.published_at, now());
    new.closed_at := null;
  end if;

  if new.status = 'closed' and old.status = 'published' then
    new.closed_at := coalesce(new.closed_at, now());
  end if;

  return new;
end;
$$;

drop trigger if exists cbt_assessments_guard_changes on public.cbt_assessments;
create trigger cbt_assessments_guard_changes
  before update on public.cbt_assessments
  for each row execute function public.guard_cbt_assessment_changes();

create or replace function public.guard_cbt_assessment_questions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_assessment_id uuid;
  v_status text;
  v_category text;
begin
  if tg_op = 'DELETE' then
    v_assessment_id := old.assessment_id;
  else
    v_assessment_id := new.assessment_id;
  end if;

  select status into v_status from public.cbt_assessments where id = v_assessment_id;
  if v_status is null then
    -- Baris ikut terhapus karena ujiannya dihapus.
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;
  if v_status <> 'draft' then
    raise exception 'Soal ujian hanya dapat diubah saat ujian berstatus Draft.';
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    select category into v_category from public.questions where id = new.question_id;
    if v_category is null or v_category <> 'cbt' then
      raise exception 'Hanya soal kategori CBT yang dapat dimasukkan ke dalam ujian.';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists cbt_assessment_questions_guard on public.cbt_assessment_questions;
create trigger cbt_assessment_questions_guard
  before insert or update or delete on public.cbt_assessment_questions
  for each row execute function public.guard_cbt_assessment_questions();

-- 3) Soal CBT yang sudah terpasang pada ujian berstatus Dipublikasikan atau Ditutup
--    tidak boleh diubah atau dihapus agar kunci jawaban dan pembahasan tidak berubah
--    di tengah atau setelah ujian berlangsung.
create or replace function public.guard_question_changes_for_cbt()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1
    from public.cbt_assessment_questions aq
    join public.cbt_assessments a on a.id = aq.assessment_id
    where aq.question_id = old.id
      and a.status <> 'draft'
  ) then
    raise exception 'Soal ini terpasang pada ujian CBT yang sudah dipublikasikan atau ditutup sehingga tidak dapat diubah atau dihapus.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists questions_guard_cbt_published on public.questions;
create trigger questions_guard_cbt_published
  before update or delete on public.questions
  for each row execute function public.guard_question_changes_for_cbt();

-- Hak akses RPC: hanya pengguna terautentikasi
revoke all on function public.cbt_start_attempt(uuid) from public, anon;
revoke all on function public.cbt_get_attempt(uuid) from public, anon;
revoke all on function public.cbt_save_answer(uuid, uuid, text, boolean) from public, anon;
revoke all on function public.cbt_submit_attempt(uuid) from public, anon;
revoke all on function public.cbt_get_result(uuid) from public, anon;
revoke all on function public.cbt_validate_assessment(uuid) from public, anon;
revoke all on function public.cbt_publish_assessment(uuid) from public, anon;
revoke all on function public.cbt_close_assessment(uuid) from public, anon;
revoke all on function public.cbt_delete_assessment(uuid) from public, anon;
revoke all on function public.cbt_teacher_results(uuid) from public, anon;

grant execute on function public.cbt_start_attempt(uuid) to authenticated;
grant execute on function public.cbt_get_attempt(uuid) to authenticated;
grant execute on function public.cbt_save_answer(uuid, uuid, text, boolean) to authenticated;
grant execute on function public.cbt_submit_attempt(uuid) to authenticated;
grant execute on function public.cbt_get_result(uuid) to authenticated;
grant execute on function public.cbt_validate_assessment(uuid) to authenticated;
grant execute on function public.cbt_publish_assessment(uuid) to authenticated;
grant execute on function public.cbt_close_assessment(uuid) to authenticated;
grant execute on function public.cbt_delete_assessment(uuid) to authenticated;
grant execute on function public.cbt_teacher_results(uuid) to authenticated;

notify pgrst, 'reload schema';
