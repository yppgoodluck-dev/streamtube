create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  reference text not null unique,
  amount bigint not null check (amount > 0), -- Paystack minor units: NGN kobo
  currency text not null default 'NGN',
  status text not null check (status in ('success')),
  created_at timestamptz not null default now()
);
create index if not exists payments_user_created_idx on public.payments(user_id,created_at desc);
alter table public.payments enable row level security;
revoke all on public.payments from anon,authenticated;
grant select on public.payments to authenticated;
drop policy if exists "Users read own payment receipts" on public.payments;
create policy "Users read own payment receipts" on public.payments for select to authenticated using (user_id=auth.uid());

-- Keep normal profile fields editable while making Premium server-verification only.
revoke insert,update on public.profiles from authenticated;
grant insert (id,display_name,channel_name,avatar_url,bio) on public.profiles to authenticated;
grant update (display_name,channel_name,avatar_url,bio,updated_at) on public.profiles to authenticated;
