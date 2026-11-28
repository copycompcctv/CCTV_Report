-- TECH ZONE: profil teknisi, foto profil, XP, dan rating.
-- Jalankan pada project Supabase CCTV Report yang dipakai aplikasi.

create table if not exists public.tech_zone_profiles (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  device_key uuid not null unique,
  display_name text not null check (char_length(btrim(display_name)) between 2 and 40),
  avatar_url text not null,
  total_xp integer not null default 0 check (total_xp >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tech_zone_xp_events (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.tech_zone_profiles(id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  activity_key text not null check (char_length(activity_key) between 1 and 100),
  activity_type text not null check (activity_type in ('quiz_correct','tts_complete')),
  points integer not null check (points between 1 and 30),
  created_at timestamptz not null default now(),
  unique(profile_id, activity_key)
);

create index if not exists tech_zone_profiles_xp_idx on public.tech_zone_profiles(total_xp desc, created_at asc);
create index if not exists tech_zone_xp_events_created_idx on public.tech_zone_xp_events(created_at desc);
create index if not exists tech_zone_xp_events_profile_idx on public.tech_zone_xp_events(profile_id, created_at desc);

alter table public.tech_zone_profiles enable row level security;
alter table public.tech_zone_xp_events enable row level security;

drop policy if exists tech_zone_profiles_read_authenticated on public.tech_zone_profiles;
create policy tech_zone_profiles_read_authenticated on public.tech_zone_profiles
for select to authenticated using (true);

drop policy if exists tech_zone_profiles_insert_owner on public.tech_zone_profiles;
create policy tech_zone_profiles_insert_owner on public.tech_zone_profiles
for insert to authenticated with check (created_by = (select auth.uid()));

drop policy if exists tech_zone_xp_events_read_authenticated on public.tech_zone_xp_events;
create policy tech_zone_xp_events_read_authenticated on public.tech_zone_xp_events
for select to authenticated using (true);

drop policy if exists tech_zone_xp_events_insert_owner on public.tech_zone_xp_events;
create policy tech_zone_xp_events_insert_owner on public.tech_zone_xp_events
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and points = case activity_type when 'quiz_correct' then 10 when 'tts_complete' then 15 else 0 end
  and activity_key = case activity_type
    when 'quiz_correct' then 'quiz:' || to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM-DD')
    when 'tts_complete' then 'tts:' || to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM-DD')
    else ''
  end
  and created_at >= now() - interval '1 minute'
  and created_at <= now() + interval '1 minute'
);

revoke all on table public.tech_zone_profiles from anon, authenticated;
grant select, insert on table public.tech_zone_profiles to authenticated;
revoke all on table public.tech_zone_xp_events from anon, authenticated;
grant select, insert on table public.tech_zone_xp_events to authenticated;

-- Trigger privat menambah XP secara konsisten; client tidak mendapat hak UPDATE total_xp.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.update_tech_zone_profile_xp()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is distinct from (select auth.uid()) then
    raise exception 'Pemilik aktivitas tidak valid';
  end if;

  update public.tech_zone_profiles
  set total_xp = total_xp + new.points,
      updated_at = now()
  where id = new.profile_id
    and created_by = new.created_by;

  if not found then
    raise exception 'Profil teknisi tidak ditemukan';
  end if;

  return new;
end;
$$;

revoke all on function private.update_tech_zone_profile_xp() from public, anon, authenticated;
drop trigger if exists tech_zone_xp_increment_profile on public.tech_zone_xp_events;
create trigger tech_zone_xp_increment_profile
after insert on public.tech_zone_xp_events
for each row execute function private.update_tech_zone_profile_xp();

create or replace function public.award_tech_zone_xp(
  p_profile_id uuid,
  p_activity_key text,
  p_activity_type text
)
returns table(awarded boolean, points integer, total_xp integer)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_owner uuid;
  v_points integer;
  v_inserted integer;
  v_total integer;
  v_activity_key text;
  v_today text := to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM-DD');
begin
  if p_activity_type = 'quiz_correct' then
    v_points := 10;
    v_activity_key := 'quiz:' || v_today;
  elsif p_activity_type = 'tts_complete' then
    v_points := 15;
    v_activity_key := 'tts:' || v_today;
  else
    raise exception 'Aktivitas TECH ZONE tidak dikenal';
  end if;

  select created_by into v_owner
  from public.tech_zone_profiles
  where id = p_profile_id;

  if not found or v_owner is distinct from (select auth.uid()) then
    raise exception 'Profil teknisi tidak ditemukan atau tidak memiliki akses';
  end if;

  insert into public.tech_zone_xp_events
    (profile_id, created_by, activity_key, activity_type, points)
  values
    (p_profile_id, (select auth.uid()), v_activity_key, p_activity_type, v_points)
  on conflict (profile_id, activity_key) do nothing;

  get diagnostics v_inserted = row_count;

  select p.total_xp into v_total
  from public.tech_zone_profiles p where p.id = p_profile_id;

  return query select (v_inserted > 0), case when v_inserted > 0 then v_points else 0 end, v_total;
end;
$$;

revoke all on function public.award_tech_zone_xp(uuid,text,text) from public, anon;
grant execute on function public.award_tech_zone_xp(uuid,text,text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tech-zone-avatars','tech-zone-avatars',true,2097152,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists tech_zone_avatar_upload_authenticated on storage.objects;
create policy tech_zone_avatar_upload_authenticated on storage.objects
for insert to authenticated
with check (
  bucket_id = 'tech-zone-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists tech_zone_avatar_select_owner on storage.objects;
create policy tech_zone_avatar_select_owner on storage.objects
for select to authenticated
using (
  bucket_id = 'tech-zone-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists tech_zone_avatar_update_owner on storage.objects;
create policy tech_zone_avatar_update_owner on storage.objects
for update to authenticated
using (
  bucket_id = 'tech-zone-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'tech-zone-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

-- Registrasi profil: device_key selalu dibuat sebagai UUID native di database.
-- Hindari pengiriman device_key dari browser agar tipe data tidak berubah menjadi text.
create or replace function public.register_tech_zone_profile(
  p_display_name text,
  p_avatar_url text,
  p_pin text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_device_key uuid := pg_catalog.gen_random_uuid();
  v_profile public.tech_zone_profiles%rowtype;
begin
  if v_uid is null then raise exception 'Silakan login kembali.'; end if;
  if char_length(btrim(coalesce(p_display_name,''))) < 2 or char_length(btrim(p_display_name)) > 40 then raise exception 'Nama teknisi harus 2–40 karakter.'; end if;
  if coalesce(p_pin,'') !~ '^[0-9]{4}$' then raise exception 'PIN harus tepat 4 angka.'; end if;
  if coalesce(p_avatar_url,'') = '' then raise exception 'Foto profil wajib diunggah.'; end if;
  if exists(select 1 from public.tech_zone_profiles where created_by=v_uid and lower(display_name)=lower(btrim(p_display_name))) then raise exception 'Nama profil sudah digunakan. Gunakan nama lain.'; end if;
  if (select count(*) from public.tech_zone_profiles where created_by=v_uid) >= 5 then raise exception 'Maksimal 5 profil teknisi sudah tercapai.'; end if;

  insert into public.tech_zone_profiles(created_by,device_key,display_name,avatar_url,pin_hash)
  values(v_uid,v_device_key::uuid,btrim(p_display_name),p_avatar_url,extensions.crypt(p_pin,extensions.gen_salt('bf',10)))
  returning * into v_profile;

  return jsonb_build_object('success',true,'profile',jsonb_build_object(
    'id',v_profile.id,
    'display_name',v_profile.display_name,
    'avatar_url',v_profile.avatar_url,
    'total_xp',v_profile.total_xp,
    'created_at',v_profile.created_at
  ));
end;
$function$;

revoke all on function public.register_tech_zone_profile(text,text,text) from public, anon;
grant execute on function public.register_tech_zone_profile(text,text,text) to authenticated;
