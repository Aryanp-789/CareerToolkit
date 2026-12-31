begin;

create table if not exists public.ebook_wiki_snapshots (
  id uuid primary key default gen_random_uuid(),
  commit_sha text not null,
  page_count integer not null check (page_count > 0),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.ebook_wiki_sync_state (
  id boolean primary key default true check (id),
  current_snapshot_id uuid references public.ebook_wiki_snapshots(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.ebook_wiki_sync_state (id)
values (true)
on conflict (id) do nothing;

create table if not exists public.ebook_wiki_pages (
  snapshot_id uuid not null references public.ebook_wiki_snapshots(id) on delete cascade,
  wiki_path text not null check (length(wiki_path) between 1 and 200),
  page_kind text not null check (page_kind in ('article', 'category', 'topic', 'ebook', 'chapter')),
  title text not null check (length(trim(title)) between 1 and 200),
  author text check (author is null or length(author) <= 160),
  summary text check (summary is null or length(summary) <= 2000),
  body_markdown text not null check (length(body_markdown) <= 1048576),
  category_slug text,
  category_name text,
  parent_category_slug text,
  parent_category_name text,
  ebook_id uuid references public.ebooks(id) on delete set null,
  chapter_order integer check (chapter_order is null or chapter_order between 1 and 999),
  learning_outcomes text[] not null default '{}',
  updated_at timestamptz not null default now(),
  check (category_slug is null or category_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  check (parent_category_slug is null or parent_category_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  check (page_kind not in ('category', 'topic') or category_slug is not null),
  check (page_kind <> 'topic' or parent_category_slug is not null),
  check (page_kind in ('ebook', 'chapter') or ebook_id is null),
  check (page_kind <> 'chapter' or chapter_order is not null),
  primary key (snapshot_id, wiki_path)
);

create index if not exists ebook_wiki_pages_snapshot_kind_idx
  on public.ebook_wiki_pages(snapshot_id, page_kind);
create index if not exists ebook_wiki_pages_snapshot_category_idx
  on public.ebook_wiki_pages(snapshot_id, category_slug);
create index if not exists ebook_wiki_pages_snapshot_ebook_chapter_idx
  on public.ebook_wiki_pages(snapshot_id, ebook_id, chapter_order)
  where ebook_id is not null;

alter table public.ebook_wiki_snapshots enable row level security;
alter table public.ebook_wiki_sync_state enable row level security;
alter table public.ebook_wiki_pages enable row level security;

revoke all on public.ebook_wiki_snapshots, public.ebook_wiki_sync_state, public.ebook_wiki_pages
  from public, anon, authenticated;

drop policy if exists "admins manage ebook wiki snapshots" on public.ebook_wiki_snapshots;
create policy "admins manage ebook wiki snapshots"
  on public.ebook_wiki_snapshots
  for all
  to authenticated
  using (public.current_profile_role() = 'admin')
  with check (public.current_profile_role() = 'admin');

drop policy if exists "current wiki sync state readable" on public.ebook_wiki_sync_state;
create policy "current wiki sync state readable"
  on public.ebook_wiki_sync_state
  for select
  to anon, authenticated
  using (true);

drop policy if exists "admins update wiki sync state" on public.ebook_wiki_sync_state;
create policy "admins update wiki sync state"
  on public.ebook_wiki_sync_state
  for update
  to authenticated
  using (public.current_profile_role() = 'admin')
  with check (public.current_profile_role() = 'admin');

drop policy if exists "current public wiki pages readable" on public.ebook_wiki_pages;
create policy "current public wiki pages readable"
  on public.ebook_wiki_pages
  for select
  to anon, authenticated
  using (
    snapshot_id = (
      select current_snapshot_id
      from public.ebook_wiki_sync_state
      where id = true
    )
    and (
      page_kind not in ('ebook', 'chapter')
      or exists (
        select 1
        from public.ebooks
        where ebooks.id = ebook_wiki_pages.ebook_id
          and ebooks.published
          and ebooks.access_level = 'free'
      )
    )
  );

drop policy if exists "admins manage ebook wiki pages" on public.ebook_wiki_pages;
create policy "admins manage ebook wiki pages"
  on public.ebook_wiki_pages
  for all
  to authenticated
  using (public.current_profile_role() = 'admin')
  with check (public.current_profile_role() = 'admin');

grant select on public.ebook_wiki_sync_state, public.ebook_wiki_pages to anon, authenticated;
grant select, insert, update, delete on public.ebook_wiki_snapshots, public.ebook_wiki_pages to authenticated;
grant update on public.ebook_wiki_sync_state to authenticated;

create or replace function public.publish_ebook_wiki_snapshot(
  p_snapshot_id uuid,
  p_expected_page_count integer
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  snapshot_page_count integer;
  actual_page_count integer;
  previous_snapshot_id uuid;
  wiki_category record;
  parent_category_id uuid;
  wiki_ebook record;
begin
  if public.current_profile_role() is distinct from 'admin' then
    raise exception 'Not authorized';
  end if;

  select page_count
  into snapshot_page_count
  from public.ebook_wiki_snapshots
  where id = p_snapshot_id;

  if not found or snapshot_page_count <> p_expected_page_count then
    raise exception 'Wiki snapshot count mismatch';
  end if;

  select count(*)::integer
  into actual_page_count
  from public.ebook_wiki_pages
  where snapshot_id = p_snapshot_id;

  if actual_page_count <> snapshot_page_count then
    raise exception 'Wiki snapshot is incomplete';
  end if;

  if exists (
    select 1
    from public.ebook_wiki_pages as page
    left join public.ebooks as ebook on ebook.id = page.ebook_id
    where page.snapshot_id = p_snapshot_id
      and page.page_kind in ('ebook', 'chapter')
      and (
        ebook.id is null
        or not ebook.published
        or ebook.access_level <> 'free'
      )
  ) then
    raise exception 'Wiki content may only be linked to published free ebooks';
  end if;

  if exists (
    select category_slug
    from public.ebook_wiki_pages
    where snapshot_id = p_snapshot_id
      and page_kind in ('category', 'topic')
    group by category_slug
    having count(*) > 1
  ) then
    raise exception 'Wiki snapshot contains duplicate category slugs';
  end if;

  for wiki_category in
    select page_kind, title, summary, category_slug, parent_category_slug
    from public.ebook_wiki_pages
    where snapshot_id = p_snapshot_id
      and page_kind in ('category', 'topic')
    order by case when page_kind = 'category' then 0 else 1 end, category_slug
  loop
    if wiki_category.page_kind = 'category' then
      insert into public.ebook_categories as existing_category (name, slug, description, parent_id)
      values (wiki_category.title, wiki_category.category_slug, wiki_category.summary, null)
      on conflict (slug) do update
      set name = excluded.name,
          description = coalesce(excluded.description, existing_category.description),
          parent_id = null;
    else
      select id
      into parent_category_id
      from public.ebook_categories
      where slug = wiki_category.parent_category_slug
        and parent_id is null;

      if parent_category_id is null then
        raise exception 'Wiki topic parent category was not found or is not a main category';
      end if;

      insert into public.ebook_categories as existing_category (name, slug, description, parent_id)
      values (
        wiki_category.title,
        wiki_category.category_slug,
        wiki_category.summary,
        parent_category_id
      )
      on conflict (slug) do update
      set name = excluded.name,
          description = coalesce(excluded.description, existing_category.description),
          parent_id = excluded.parent_id;
    end if;
  end loop;

  if exists (
    select 1
    from public.ebook_wiki_pages as page
    where page.snapshot_id = p_snapshot_id
      and (
        (page.category_slug is not null and not exists (
          select 1 from public.ebook_categories as category where category.slug = page.category_slug
        ))
        or (page.parent_category_slug is not null and not exists (
          select 1
          from public.ebook_categories as parent
          where parent.slug = page.parent_category_slug
            and parent.parent_id is null
        ))
      )
  ) then
    raise exception 'Wiki page references an unknown category';
  end if;

  for wiki_ebook in
    select ebook_id, title, author, summary, learning_outcomes, category_slug
    from public.ebook_wiki_pages
    where snapshot_id = p_snapshot_id
      and page_kind = 'ebook'
      and ebook_id is not null
  loop
    if not exists (
      select 1
      from public.ebooks
      where id = wiki_ebook.ebook_id
        and access_level = 'free'
    ) then
      raise exception 'Wiki content may only be linked to an existing free ebook';
    end if;

    update public.ebooks as ebook
    set title = wiki_ebook.title,
        author = coalesce(wiki_ebook.author, ebook.author),
        description = coalesce(wiki_ebook.summary, ebook.description),
        learning_outcomes = case
          when cardinality(wiki_ebook.learning_outcomes) > 0 then wiki_ebook.learning_outcomes
          else ebook.learning_outcomes
        end,
        category_id = case
          when wiki_ebook.category_slug is not null then (
            select category.id
            from public.ebook_categories as category
            where category.slug = wiki_ebook.category_slug
          )
          else ebook.category_id
        end,
        updated_at = now()
    where ebook.id = wiki_ebook.ebook_id;
  end loop;

  select current_snapshot_id
  into previous_snapshot_id
  from public.ebook_wiki_sync_state
  where id = true
  for update;

  update public.ebook_wiki_sync_state
  set current_snapshot_id = p_snapshot_id,
      updated_at = now()
  where id = true;

  if previous_snapshot_id is not null and previous_snapshot_id <> p_snapshot_id then
    delete from public.ebook_wiki_snapshots where id = previous_snapshot_id;
  end if;

  delete from public.ebook_wiki_snapshots
  where id <> p_snapshot_id
    and created_at < now() - interval '7 days';
end;
$$;

revoke all on function public.publish_ebook_wiki_snapshot(uuid, integer) from public, anon;
grant execute on function public.publish_ebook_wiki_snapshot(uuid, integer) to authenticated;

commit;
