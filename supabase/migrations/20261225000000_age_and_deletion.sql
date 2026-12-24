-- Mochingo accounts, part 2: age confirmation and "Delete account".
-- Run once in Supabase after the first file: SQL Editor > paste all of this > Run.
-- It either finishes completely or changes nothing.

begin;

-- When the learner confirmed being 18 or over. The birth date itself is never stored,
-- and learners cannot change this column.
alter table public.profiles add column adult_confirmed_at timestamptz;

create or replace function public.handle_new_user() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, display_name, adult_confirmed_at)
  values (
    new.id,
    coalesce(nullif(left(trim(coalesce(
      new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')), 40), ''), 'Learner'),
    case when new.raw_user_meta_data ->> 'adult' = 'true' then now() end
  )
  on conflict (user_id) do nothing;
  return new;
end $$;

-- Deletes the signed-in learner's own login. The profile, progress and subscription rows
-- are linked to it, so they are deleted with it.
create function public.delete_my_account() returns void
  language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = me;
end $$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

commit;
