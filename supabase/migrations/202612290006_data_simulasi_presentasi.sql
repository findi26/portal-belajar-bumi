-- Migrasi 6: Data Simulasi Presentasi
-- Membuat kelas (jika belum ada), 5 akun siswa simulasi, 1 ujian CBT terpublikasi
-- berisi 40 soal (10 per subtopik), hasil pengerjaan CBT beserta analisis butir soal,
-- nilai latihan/game/simulasi, serta catatan learning_events.
--
-- Akun yang dihubungkan:
--   Guru  : dairyfindi@gmail.com
--   Murid : findiani2606@gmail.com (ikut ditambahkan nilai simulasi bila belum ada)
--
-- Bersifat idempoten: aman dijalankan ulang di Supabase SQL Editor tanpa menggandakan data.
-- Jalankan setelah migrasi 001 sampai 005.

create extension if not exists "pgcrypto";

do $$
declare
  v_teacher_id uuid;
  v_main_student_id uuid;
  v_class_id uuid;
  v_assessment_id constant uuid := 'f1000000-0000-4000-8000-000000000001'::uuid;
  v_has_provider_id boolean;

  v_q_ids uuid[];
  v_q_count integer;
  v_q_id uuid;
  v_q_answer text;
  v_wrong_answer text;
  v_idx integer;

  v_rec record;
  v_user_id uuid;
  v_email text;
  v_attempt_id uuid;
  v_correct_target integer;
  v_correct_count integer;
  v_score integer;
  v_started timestamptz;
  v_submitted timestamptz;
  v_q_order jsonb;

  v_sim_students uuid[] := array[]::uuid[];
  v_student_names text[] := array[
    'Adi Pratama',
    'Putri Ayuning',
    'Budi Santoso',
    'Citra Kirana',
    'Rizky Saputra'
  ];
  v_student_usernames text[] := array[
    'adi.pratama',
    'putri.ayuning',
    'budi.santoso',
    'citra.kirana',
    'rizky.saputra'
  ];
  v_student_nos text[] := array[
    'CBT-2026-001',
    'CBT-2026-002',
    'CBT-2026-003',
    'CBT-2026-004',
    'CBT-2026-005'
  ];
  v_student_targets integer[] := array[36, 34, 26, 32, 38];
  v_student_ids uuid[] := array[
    'e1000000-0000-4000-8000-000000000001'::uuid,
    'e1000000-0000-4000-8000-000000000002'::uuid,
    'e1000000-0000-4000-8000-000000000003'::uuid,
    'e1000000-0000-4000-8000-000000000004'::uuid,
    'e1000000-0000-4000-8000-000000000005'::uuid
  ];
  v_attempt_ids uuid[] := array[
    'a1000000-0000-4000-8000-000000000001'::uuid,
    'a1000000-0000-4000-8000-000000000002'::uuid,
    'a1000000-0000-4000-8000-000000000003'::uuid,
    'a1000000-0000-4000-8000-000000000004'::uuid,
    'a1000000-0000-4000-8000-000000000005'::uuid
  ];
  v_main_attempt_id constant uuid := 'a1000000-0000-4000-8000-000000000099'::uuid;
begin
  -- 1. Cari akun guru demo
  select id into v_teacher_id
  from auth.users
  where lower(email) = 'dairyfindi@gmail.com'
  limit 1;

  if v_teacher_id is null then
    raise notice 'Akun guru dairyfindi@gmail.com belum ditemukan di auth.users. Migrasi simulasi dilewati.';
    return;
  end if;

  -- Pastikan profil guru ada
  insert into public.profiles (id, full_name, role)
  values (v_teacher_id, 'Ni Putu Tresnya Findiani', 'guru')
  on conflict (id) do nothing;

  -- 2. Cari kelas milik guru, atau buat satu kelas simulasi
  select id into v_class_id
  from public.classes
  where teacher_id = v_teacher_id
  order by created_at asc
  limit 1;

  if v_class_id is null then
    insert into public.classes (id, class_name, class_code, teacher_id)
    values ('c1000000-0000-4000-8000-000000000001'::uuid, 'Kelas V-A Simulasi', 'VAB123', v_teacher_id)
    on conflict (class_code) do update set teacher_id = excluded.teacher_id
    returning id into v_class_id;
  end if;

  -- 3. Cek bentuk kolom provider_id di auth.identities
  select exists (
    select 1
    from information_schema.columns
    where table_schema = 'auth'
      and table_name = 'identities'
      and column_name = 'provider_id'
      and is_generated = 'NEVER'
  ) into v_has_provider_id;

  -- 4. Buat 5 akun siswa simulasi (sandi default: Siswa123!)
  for v_idx in 1..5 loop
    v_email := v_student_usernames[v_idx] || '@siswa.portalbelajarbumi.local';

    select id into v_user_id
    from auth.users
    where lower(email) = v_email
    limit 1;

    if v_user_id is null then
      v_user_id := v_student_ids[v_idx];
      insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password,
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, confirmation_token, recovery_token,
        email_change_token_new, email_change
      ) values (
        '00000000-0000-0000-0000-000000000000'::uuid,
        v_user_id,
        'authenticated',
        'authenticated',
        v_email,
        crypt('Siswa123!', gen_salt('bf')),
        now(),
        jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
        jsonb_build_object('full_name', v_student_names[v_idx], 'role', 'siswa', 'username', v_student_usernames[v_idx]),
        now() - ((10 - v_idx) || ' days')::interval,
        now(), '', '', '', ''
      )
      on conflict (id) do nothing;

      if v_has_provider_id then
        insert into auth.identities (
          id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
        ) values (
          gen_random_uuid(), v_user_id,
          jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
          'email', v_user_id::text, now(), now(), now()
        )
        on conflict do nothing;
      else
        insert into auth.identities (
          id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
        ) values (
          gen_random_uuid(), v_user_id,
          jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
          'email', now(), now(), now()
        )
        on conflict do nothing;
      end if;
    end if;

    insert into public.profiles (id, full_name, role, class_id, username, participant_no)
    values (v_user_id, v_student_names[v_idx], 'siswa', v_class_id, v_student_usernames[v_idx], v_student_nos[v_idx])
    on conflict (id) do update
      set class_id = coalesce(public.profiles.class_id, excluded.class_id),
          username = coalesce(public.profiles.username, excluded.username),
          participant_no = coalesce(public.profiles.participant_no, excluded.participant_no);

    v_sim_students := array_append(v_sim_students, v_user_id);
  end loop;

  -- 5. Cari akun murid utama (findiani2606@gmail.com) dan kaitkan ke kelas bila belum punya kelas
  select id into v_main_student_id
  from auth.users
  where lower(email) = 'findiani2606@gmail.com'
  limit 1;

  if v_main_student_id is not null then
    insert into public.profiles (id, full_name, role, class_id)
    values (v_main_student_id, 'Findiani (Demo Murid)', 'siswa', v_class_id)
    on conflict (id) do update
      set class_id = coalesce(public.profiles.class_id, excluded.class_id);
  end if;

  -- 6. Ambil 40 soal CBT (10 per subtopik kanonik)
  select array_agg(q.id order by q.sub_topic, q.id)
  into v_q_ids
  from (
    select id, sub_topic,
           row_number() over (partition by sub_topic order by created_at asc, id asc) as rn
    from public.questions
    where category = 'cbt'
      and sub_topic in (
        'Pengertian dan Susunan Lapisan Bumi',
        'Karakteristik Tiap Lapisan Bumi',
        'Pergerakan Material Mantel dan Lempeng Bumi',
        'Mengidentifikasi dan Mengurutkan Struktur Bumi'
      )
  ) q
  where q.rn <= 10;

  v_q_count := coalesce(array_length(v_q_ids, 1), 0);

  if v_q_count = 40 then
    -- 7. Buat ujian CBT simulasi dalam status draft dulu agar trigger integritas lolos
    if not exists (select 1 from public.cbt_assessments where id = v_assessment_id) then
      insert into public.cbt_assessments (
        id, teacher_id, class_id, title, description,
        start_at, end_at, duration_minutes, max_attempts, kkm,
        shuffle_questions, shuffle_options, show_explanation, status
      ) values (
        v_assessment_id,
        v_teacher_id,
        v_class_id,
        'Evaluasi Akhir Struktur Lapisan Bumi (Simulasi)',
        'Ujian CBT simulasi untuk presentasi. Terdiri atas 40 soal pilihan ganda (10 soal per subtopik) dengan KKM 75.',
        now() - interval '7 days',
        now() + interval '30 days',
        60, 2, 75, true, true, true, 'draft'
      );

      for v_idx in 1..40 loop
        insert into public.cbt_assessment_questions (assessment_id, question_id, position)
        values (v_assessment_id, v_q_ids[v_idx], v_idx)
        on conflict (assessment_id, question_id) do nothing;
      end loop;

      update public.cbt_assessments
      set status = 'published', published_at = now() - interval '6 days'
      where id = v_assessment_id;
    end if;

    v_q_order := to_jsonb(v_q_ids);

    -- 8. Isi hasil CBT untuk 5 siswa simulasi
    for v_idx in 1..5 loop
      v_user_id := v_sim_students[v_idx];
      v_attempt_id := v_attempt_ids[v_idx];
      v_correct_target := v_student_targets[v_idx];
      v_started := now() - ((6 - v_idx) || ' days')::interval - interval '45 minutes';
      v_submitted := now() - ((6 - v_idx) || ' days')::interval;

      if not exists (
        select 1 from public.cbt_attempts
        where assessment_id = v_assessment_id and student_id = v_user_id and attempt_number = 1
      ) then
        insert into public.cbt_attempts (
          id, assessment_id, student_id, class_id, attempt_number, status,
          started_at, expires_at, submitted_at, last_saved_at,
          score, correct_count, total_questions, passed,
          question_order, option_orders
        ) values (
          v_attempt_id, v_assessment_id, v_user_id, v_class_id, 1, 'submitted',
          v_started, v_started + interval '60 minutes', v_submitted, v_submitted,
          round((v_correct_target::numeric / 40) * 100)::integer,
          v_correct_target, 40,
          round((v_correct_target::numeric / 40) * 100)::integer >= 75,
          v_q_order, '{}'::jsonb
        );

        v_correct_count := 0;
        for v_rec in
          select q.id, q.correct_answer, row_number() over (order by q.sub_topic, q.id) as rn
          from public.questions q
          where q.id = any(v_q_ids)
        loop
          v_wrong_answer := case v_rec.correct_answer
            when 'A' then 'B'
            when 'B' then 'C'
            when 'C' then 'D'
            else 'A'
          end;

          insert into public.cbt_answers (
            attempt_id, question_id, selected_answer, is_correct, is_flagged, answered_at, updated_at
          ) values (
            v_attempt_id,
            v_rec.id,
            case when v_rec.rn <= v_correct_target then v_rec.correct_answer else v_wrong_answer end,
            v_rec.rn <= v_correct_target,
            (v_rec.rn % 11 = 0),
            v_started + (v_rec.rn || ' minutes')::interval,
            v_submitted
          )
          on conflict (attempt_id, question_id) do nothing;

          if v_rec.rn <= v_correct_target then
            v_correct_count := v_correct_count + 1;
          end if;
        end loop;

        v_score := round((v_correct_count::numeric / 40) * 100)::integer;
        insert into public.student_scores (
          student_id, activity_type, score, max_score, details, cbt_attempt_id, completed_at
        ) values (
          v_user_id, 'cbt', v_score, 100,
          jsonb_build_object(
            'assessment_id', v_assessment_id,
            'title', 'Evaluasi Akhir Struktur Lapisan Bumi (Simulasi)',
            'correct_count', v_correct_count,
            'total_questions', 40,
            'kkm', 75,
            'passed', v_score >= 75,
            'simulasi', true
          ),
          v_attempt_id, v_submitted
        )
        on conflict (cbt_attempt_id) do nothing;
      end if;
    end loop;

    -- 9. Isi 1 hasil CBT simulasi untuk murid utama bila belum ada attempt
    if v_main_student_id is not null and not exists (
      select 1 from public.cbt_attempts
      where assessment_id = v_assessment_id and student_id = v_main_student_id and attempt_number = 1
    ) then
      v_started := now() - interval '1 day 40 minutes';
      v_submitted := now() - interval '1 day';

      insert into public.cbt_attempts (
        id, assessment_id, student_id, class_id, attempt_number, status,
        started_at, expires_at, submitted_at, last_saved_at,
        score, correct_count, total_questions, passed,
        question_order, option_orders
      ) values (
        v_main_attempt_id, v_assessment_id, v_main_student_id, v_class_id, 1, 'submitted',
        v_started, v_started + interval '60 minutes', v_submitted, v_submitted,
        88, 35, 40, true, v_q_order, '{}'::jsonb
      );

      for v_rec in
        select q.id, q.correct_answer, row_number() over (order by q.sub_topic, q.id) as rn
        from public.questions q
        where q.id = any(v_q_ids)
      loop
        v_wrong_answer := case v_rec.correct_answer
          when 'A' then 'C'
          when 'B' then 'D'
          when 'C' then 'A'
          else 'B'
        end;

        insert into public.cbt_answers (
          attempt_id, question_id, selected_answer, is_correct, is_flagged, answered_at, updated_at
        ) values (
          v_main_attempt_id,
          v_rec.id,
          case when v_rec.rn <= 35 then v_rec.correct_answer else v_wrong_answer end,
          v_rec.rn <= 35,
          false,
          v_started + (v_rec.rn || ' minutes')::interval,
          v_submitted
        )
        on conflict (attempt_id, question_id) do nothing;
      end loop;

      insert into public.student_scores (
        student_id, activity_type, score, max_score, details, cbt_attempt_id, completed_at
      ) values (
        v_main_student_id, 'cbt', 88, 100,
        jsonb_build_object(
          'assessment_id', v_assessment_id,
          'title', 'Evaluasi Akhir Struktur Lapisan Bumi (Simulasi)',
          'correct_count', 35,
          'total_questions', 40,
          'kkm', 75,
          'passed', true,
          'simulasi', true
        ),
        v_main_attempt_id, v_submitted
      )
      on conflict (cbt_attempt_id) do nothing;
    end if;
  else
    raise notice 'Soal CBT baru berjumlah % (butuh 40 soal: 10 per subtopik). Jalankan migrasi 003 terlebih dahulu.', v_q_count;
  end if;

  -- 10. Nilai aktivitas non-CBT (Bank Soal, Game Petualangan, Misi Inti Bumi) untuk 5 siswa simulasi
  for v_idx in 1..5 loop
    v_user_id := v_sim_students[v_idx];

    if not exists (
      select 1 from public.student_scores
      where student_id = v_user_id and activity_type = 'bank_soal'
        and coalesce((details->>'simulasi')::boolean, false) = true
    ) then
      insert into public.student_scores (student_id, activity_type, score, max_score, details, completed_at)
      values
        (
          v_user_id, 'bank_soal',
          (array[90, 80, 70, 85, 95])[v_idx], 100,
          jsonb_build_object('sub_topic', 'Pengertian dan Susunan Lapisan Bumi', 'simulasi', true),
          now() - ((8 - v_idx) || ' days')::interval
        ),
        (
          v_user_id, 'game_petualangan',
          (array[85, 90, 65, 80, 95])[v_idx], 100,
          jsonb_build_object('level', 'Petualangan Bumi', 'simulasi', true),
          now() - ((7 - v_idx) || ' days')::interval
        ),
        (
          v_user_id, 'simulasi_drag_drop',
          (array[100, 90, 75, 85, 100])[v_idx], 100,
          jsonb_build_object('modul', 'Misi Inti Bumi', 'simulasi', true),
          now() - ((6 - v_idx) || ' days')::interval
        );
    end if;

    -- Learning Analytics events
    if not exists (
      select 1 from public.learning_events
      where student_id = v_user_id
        and coalesce((metadata->>'simulasi')::boolean, false) = true
    ) then
      insert into public.learning_events (student_id, event_type, resource, duration_seconds, metadata, created_at)
      values
        (v_user_id, 'login', 'portal', null, jsonb_build_object('simulasi', true), now() - ((8 - v_idx) || ' days')::interval),
        (v_user_id, 'material_view', 'scrapbook', 240 + (v_idx * 30), jsonb_build_object('simulasi', true), now() - ((8 - v_idx) || ' days')::interval + interval '5 minutes'),
        (v_user_id, 'material_view', 'poster', 180 + (v_idx * 25), jsonb_build_object('simulasi', true), now() - ((7 - v_idx) || ' days')::interval),
        (v_user_id, 'time_spent', 'video', 300 + (v_idx * 20), jsonb_build_object('simulasi', true), now() - ((7 - v_idx) || ' days')::interval + interval '10 minutes'),
        (v_user_id, 'assessment', 'bank_soal', 420, jsonb_build_object('simulasi', true), now() - ((6 - v_idx) || ' days')::interval),
        (v_user_id, 'completion', 'cbt', 1800 + (v_idx * 120), jsonb_build_object('simulasi', true), now() - ((6 - v_idx) || ' days')::interval);
    end if;
  end loop;
end $$;
