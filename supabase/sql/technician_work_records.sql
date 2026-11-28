-- TECHNICIAN WORK TOOLS
-- Jalankan satu kali di Supabase Dashboard > SQL Editor.
-- Data hanya dapat dibaca/diubah oleh akun yang membuatnya (auth.uid()).

create table if not exists public.technician_work_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  work_type text not null default 'cctv'
    check (work_type in ('cctv','komputer','jaringan','printer')),
  customer_name text not null default '',
  device_name text not null default '',
  work_date date not null default (now() at time zone 'Asia/Jakarta')::date,
  checklist jsonb not null default '[]'::jsonb,
  findings text not null default '',
  actions_taken text not null default '',
  result text not null default 'Normal / selesai',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists technician_work_records_owner_updated_idx
  on public.technician_work_records (owner_id, updated_at desc);

alter table public.technician_work_records enable row level security;

drop policy if exists technician_work_records_select_own on public.technician_work_records;
create policy technician_work_records_select_own
  on public.technician_work_records
  for select to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists technician_work_records_insert_own on public.technician_work_records;
create policy technician_work_records_insert_own
  on public.technician_work_records
  for insert to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists technician_work_records_update_own on public.technician_work_records;
create policy technician_work_records_update_own
  on public.technician_work_records
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists technician_work_records_delete_own on public.technician_work_records;
create policy technician_work_records_delete_own
  on public.technician_work_records
  for delete to authenticated
  using ((select auth.uid()) = owner_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.technician_work_records to authenticated;

create or replace function public.set_technician_work_records_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists technician_work_records_set_updated_at on public.technician_work_records;
create trigger technician_work_records_set_updated_at
  before update on public.technician_work_records
  for each row execute function public.set_technician_work_records_updated_at();

-- Verifikasi setelah SQL dijalankan:
-- select count(*) from public.technician_work_records;
