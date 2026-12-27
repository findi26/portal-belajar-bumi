-- 004: Akun siswa dengan username dan nomor peserta
-- Menambah kolom profiles.username dan profiles.participant_no, lalu RPC guru_tambah_siswa
-- agar guru dapat membuat akun siswa langsung dari dashboard.
--
-- Siswa masuk memakai username. Supabase Auth menyimpan akun dengan email internal
-- <username>@siswa.portalbelajarbumi.local yang tidak pernah ditampilkan kepada siswa.
-- Jalankan berkas ini di SQL Editor Supabase sebagai pemilik proyek.

alter table public.profiles add column if not exists username text;
alter table public.profiles add column if not exists participant_no text;

create unique index if not exists profiles_username_unique_idx
  on public.profiles (lower(username))
  where username is not null;

comment on column public.profiles.username is
  'Username login siswa (huruf kecil, 3-30 karakter: a-z, 0-9, titik, garis bawah).';
comment on column public.profiles.participant_no is
  'Nomor peserta siswa untuk administrasi ujian.';

create or replace function public.guru_tambah_siswa(
  p_full_name text,
  p_username text,
  p_password text,
  p_class_id uuid,
  p_participant_no text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_nama text := btrim(coalesce(p_full_name, ''));
  v_username text := lower(btrim(coalesce(p_username, '')));
  v_participant text := nullif(btrim(coalesce(p_participant_no, '')), '');
  v_email text;
  v_user_id uuid;
  v_profile_id uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Sesi tidak ditemukan. Silakan masuk kembali.');
  end if;

  if not exists (
    select 1 from public.profiles p where p.id = v_uid and p.role = 'guru'
  ) then
    return jsonb_build_object('ok', false, 'error', 'Hanya guru yang dapat menambah akun siswa.');
  end if;

  if not exists (
    select 1 from public.classes c where c.id = p_class_id and c.teacher_id = v_uid
  ) then
    return jsonb_build_object('ok', false, 'error', 'Kelas tidak ditemukan atau bukan milik akun guru ini.');
  end if;

  if char_length(v_nama) < 2 then
    return jsonb_build_object('ok', false, 'error', 'Nama lengkap siswa minimal 2 karakter.');
  end if;

  if v_username !~ '^[a-z0-9._]{3,30}$' then
    return jsonb_build_object('ok', false, 'error', 'Username harus 3-30 karakter dan hanya boleh berisi huruf kecil, angka, titik, atau garis bawah.');
  end if;

  if char_length(coalesce(p_password, '')) < 6 then
    return jsonb_build_object('ok', false, 'error', 'Kata sandi minimal 6 karakter.');
  end if;

  if v_participant is not null and char_length(v_participant) > 40 then
    return jsonb_build_object('ok', false, 'error', 'Nomor peserta maksimal 40 karakter.');
  end if;

  v_email := v_username || '@siswa.portalbelajarbumi.local';

  if exists (select 1 from public.profiles p where lower(p.username) = v_username) then
    return jsonb_build_object('ok', false, 'error', 'Username sudah dipakai siswa lain. Gunakan username lain.');
  end if;

  -- Cegah bentrok dengan akun Auth yang mungkin belum memiliki baris profil.
  if exists (select 1 from auth.users u where lower(u.email) = v_email) then
    return jsonb_build_object('ok', false, 'error', 'Username sudah dipakai siswa lain. Gunakan username lain.');
  end if;

  v_user_id := gen_random_uuid();

  begin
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
      crypt(p_password, gen_salt('bf')),
      now(),
      jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
      jsonb_build_object('full_name', v_nama, 'role', 'siswa', 'username', v_username),
      now(), now(), '', '', '', ''
    );
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'Username sudah dipakai siswa lain. Gunakan username lain.');
  end;

  -- Skema auth.identities berbeda antarversi Supabase: provider_id terkadang kolom biasa,
  -- terkadang kolom generated. Pilih bentuk insert sesuai kondisi kolom saat fungsi dijalankan.
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'auth'
      and table_name = 'identities'
      and column_name = 'provider_id'
      and is_generated = 'NEVER'
  ) then
    insert into auth.identities (
      id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
    ) values (
      gen_random_uuid(), v_user_id,
      jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
      'email', v_user_id::text, now(), now(), now()
    );
  else
    insert into auth.identities (
      id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
    ) values (
      gen_random_uuid(), v_user_id,
      jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    );
  end if;

  insert into public.profiles (id, full_name, role, class_id, username, participant_no)
  values (v_user_id, v_nama, 'siswa', p_class_id, v_username, v_participant)
  returning id into v_profile_id;

  return jsonb_build_object(
    'ok', true,
    'profile', jsonb_build_object(
      'id', v_profile_id,
      'full_name', v_nama,
      'username', v_username,
      'class_id', p_class_id,
      'participant_no', v_participant
    )
  );
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'Username sudah dipakai siswa lain. Gunakan username lain.');
end;
$$;

revoke all on function public.guru_tambah_siswa(text, text, text, uuid, text) from public;
revoke all on function public.guru_tambah_siswa(text, text, text, uuid, text) from anon;
grant execute on function public.guru_tambah_siswa(text, text, text, uuid, text) to authenticated;
