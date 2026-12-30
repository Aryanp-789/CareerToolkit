-- Stop signed-in users from changing profiles.role (including granting themselves admin).
-- The database owner in the Supabase SQL Editor, and the service_role key, can still change roles.
-- Run this after 001_initial_schema.sql.

begin;

-- security invoker is required: current_user must be the person making the change.
-- A security definer function would see the owner (postgres) and would allow every role change.
create or replace function public.can_manage_profile_role()
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(auth.jwt() ->> 'role', '') = 'service_role'
      or current_user in ('postgres', 'supabase_admin', 'service_role');
$$;

-- security definer so the policy can read the caller's current role without looping through RLS.
create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

revoke all on function public.can_manage_profile_role() from public, anon, authenticated;
grant execute on function public.can_manage_profile_role() to authenticated, service_role;

revoke all on function public.current_profile_role() from public, anon, authenticated;
grant execute on function public.current_profile_role() to authenticated, service_role;

revoke update on table public.profiles from anon, authenticated;
grant update (full_name, phone) on table public.profiles to authenticated;

drop policy if exists "profiles update self" on public.profiles;
create policy "profiles update self"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = public.current_profile_role()
  );

create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if not public.can_manage_profile_role() then
      new.role := 'candidate';
    end if;
    return new;
  end if;

  if new.id is distinct from old.id then
    raise exception 'Changing profile id is not allowed';
  end if;

  if new.role is distinct from old.role and not public.can_manage_profile_role() then
    raise exception 'Changing profile role is not allowed';
  end if;

  return new;
end;
$$;

revoke all on function public.protect_profile_privileges() from public, anon, authenticated;
grant execute on function public.protect_profile_privileges() to authenticated, service_role;

drop trigger if exists protect_profile_privileges on public.profiles;
create trigger protect_profile_privileges
  before insert or update on public.profiles
  for each row
  execute procedure public.protect_profile_privileges();

commit;
