-- Mochingo accounts: profiles, progress and subscriptions.
-- Run once in Supabase: SQL Editor > paste all of this > Run.
-- It either finishes completely or changes nothing.

begin;

-- 1. PROFILES: one row per learner, made automatically at sign-up
create table public.profiles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Learner' check (char_length(display_name) between 1 and 40),
  level        smallint not null default 2 check (level between 2 and 5), -- hardest JLPT level practised: 5 = N5, 4 = N4+, 3 = N3+, 2 = N2+
  daily_goal   smallint not null default 20 check (daily_goal between 1 and 500),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- 2. PROGRESS: one row per learner for each kind of saved data,
--    so one answer does not send the learner's whole history again
create table public.progress (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind       text not null check (kind in (
    'answers', 'cards', 'days', 'forms', 'sessions', 'ranked', 'streak', 'roadmap',
    'known_vocab', 'known_kanji', 'kana', 'mock_tests', 'best_scores'
  )),
  data       jsonb not null check (octet_length(data::text) <= 3000000), -- about 3 MB
  updated_at timestamptz not null default now(),
  primary key (user_id, kind)
);

-- 3. SUBSCRIPTIONS: learners can read their own row. Only the payment server can write it.
--    No row means the free plan.
create table public.subscriptions (
  user_id                  uuid primary key references auth.users (id) on delete cascade,
  plan                     text not null default 'premium',
  status                   text not null check (status in ('trialing', 'active', 'past_due', 'canceled', 'expired')),
  provider                 text not null, -- the payment company
  provider_customer_id     text,
  provider_subscription_id text,
  current_period_end       timestamptz,
  cancel_at_period_end     boolean not null default false,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  unique (provider, provider_subscription_id)
);

-- 4. SECURITY: start with no access, then allow only what the app needs
alter table public.profiles enable row level security;
alter table public.progress enable row level security;
alter table public.subscriptions enable row level security;

revoke all on public.profiles, public.progress, public.subscriptions from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, level, daily_goal) on public.profiles to authenticated;
grant select, insert, update, delete on public.progress to authenticated;
grant select on public.subscriptions to authenticated;
grant select, insert, update, delete on public.profiles, public.progress, public.subscriptions to service_role;

create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Change own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Use own progress" on public.progress
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Read own subscription" on public.subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);

-- 5. AUTOMATIC PARTS
-- the server sets updated_at, because a device clock can be wrong
create function public.set_updated_at() returns trigger
  language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger progress_updated before insert or update on public.progress
  for each row execute function public.set_updated_at();
create trigger subscriptions_updated before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- make a profile for each new account, with the name from Google or GitHub if there is one
create function public.handle_new_user() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, coalesce(nullif(left(trim(coalesce(
    new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')), 40), ''), 'Learner'))
  on conflict (user_id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

revoke execute on function public.set_updated_at(), public.handle_new_user() from public, anon, authenticated;

-- accounts made before this file was run
insert into public.profiles (user_id) select id from auth.users on conflict do nothing;

commit;
