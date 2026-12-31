begin;

create table if not exists public.ebook_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  created_at timestamptz not null default now()
);

alter table public.ebooks
  add column if not exists category_id uuid,
  add column if not exists cover_path text,
  add column if not exists access_level text,
  add column if not exists updated_at timestamptz;

update public.ebooks
set access_level = case when price_paise > 0 then 'restricted' else 'free' end
where access_level is null;

update public.ebooks
set access_level = 'restricted'
where price_paise > 0
  and access_level = 'free';

update public.ebooks
set updated_at = now()
where updated_at is null;

alter table public.ebooks
  alter column access_level set default 'free',
  alter column access_level set not null,
  alter column updated_at set default now(),
  alter column updated_at set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.ebooks'::regclass
      and conname = 'ebooks_category_id_fkey'
  ) then
    alter table public.ebooks
      add constraint ebooks_category_id_fkey
      foreign key (category_id)
      references public.ebook_categories(id)
      on delete set null;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.ebooks'::regclass
      and conname = 'ebooks_access_level_check'
  ) then
    alter table public.ebooks
      add constraint ebooks_access_level_check
      check (access_level in ('free', 'restricted'));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.ebooks'::regclass
      and conname = 'ebooks_restricted_price_check'
  ) then
    alter table public.ebooks
      add constraint ebooks_restricted_price_check
      check (access_level <> 'restricted' or price_paise > 0);
  end if;
end;
$$;

create index if not exists ebooks_published_category_idx
  on public.ebooks(category_id, published);

alter table public.ebooks enable row level security;
alter table public.ebook_categories enable row level security;

drop policy if exists "published ebooks readable" on public.ebooks;
create policy "published ebooks readable"
  on public.ebooks
  for select
  to anon, authenticated
  using (published = true);

drop policy if exists "ebook categories readable" on public.ebook_categories;
create policy "ebook categories readable"
  on public.ebook_categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists "admin manage ebook categories" on public.ebook_categories;
create policy "admin manage ebook categories"
  on public.ebook_categories
  for all
  to authenticated
  using (public.current_profile_role() = 'admin')
  with check (public.current_profile_role() = 'admin');

drop policy if exists "admin manage ebooks" on public.ebooks;
create policy "admin manage ebooks"
  on public.ebooks
  for all
  to authenticated
  using (public.current_profile_role() = 'admin')
  with check (public.current_profile_role() = 'admin');

grant select on public.ebooks, public.ebook_categories to anon, authenticated;
grant insert, update, delete on public.ebooks, public.ebook_categories to authenticated;

commit;
