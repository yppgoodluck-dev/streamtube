create table if not exists public.takedown_notices (
  id uuid primary key default gen_random_uuid(),
  complainant_name text not null check (char_length(trim(complainant_name)) between 2 and 160),
  complainant_contact text not null check (char_length(trim(complainant_contact)) between 3 and 320),
  work_description text not null check (char_length(trim(work_description)) between 10 and 5000),
  infringing_video_url text not null check (char_length(trim(infringing_video_url)) between 8 and 2048),
  declaration_text text not null check (char_length(trim(declaration_text)) between 20 and 2000),
  declaration_under_oath boolean not null default false check (declaration_under_oath),
  information_accurate_and_authorized boolean not null default false check (information_accurate_and_authorized),
  good_faith boolean not null default false check (good_faith),
  signature text not null check (char_length(trim(signature)) between 2 and 160),
  status text not null default 'pending' check (status in ('pending', 'reviewing', 'actioned', 'rejected', 'closed')),
  created_at timestamptz not null default now()
);

alter table public.takedown_notices enable row level security;

-- Takedown notices contain personal contact details. Public clients can submit
-- a notice but cannot read, update, or delete submitted records.
revoke all on table public.takedown_notices from anon, authenticated;
grant insert on table public.takedown_notices to anon, authenticated;

drop policy if exists "Anyone can submit a copyright takedown notice" on public.takedown_notices;
create policy "Anyone can submit a copyright takedown notice"
  on public.takedown_notices
  for insert
  to anon, authenticated
  with check (
    declaration_under_oath is true
    and information_accurate_and_authorized is true
    and good_faith is true
  );

comment on table public.takedown_notices is
  'Private copyright takedown submissions; consumer roles may insert but cannot read notice records.';
