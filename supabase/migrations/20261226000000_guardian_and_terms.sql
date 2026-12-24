-- Mochingo accounts, part 3: ages 13 to 17 with a parent's permission, and the Terms of use.
-- Run once in Supabase, in a new empty query: SQL Editor > + > paste all of this > Run.
-- It either finishes completely or changes nothing.

begin;

-- When a parent or guardian gave permission (ages 13 to 17), and when the Terms were accepted.
-- Learners cannot change these columns.
alter table public.profiles
  add column guardian_confirmed_at timestamptz,
  add column terms_accepted_at timestamptz;

create or replace function public.handle_new_user() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, display_name, adult_confirmed_at, guardian_confirmed_at, terms_accepted_at)
  values (
    new.id,
    coalesce(nullif(left(trim(coalesce(
      new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')), 40), ''), 'Learner'),
    case when new.raw_user_meta_data ->> 'adult' = 'true' then now() end,
    case when new.raw_user_meta_data ->> 'guardian' = 'true' then now() end,
    case when new.raw_user_meta_data ->> 'terms' = 'true' then now() end
  )
  on conflict (user_id) do nothing;
  return new;
end $$;

commit;
