begin;

alter table public.ebook_categories
  add column if not exists parent_id uuid
    references public.ebook_categories(id) on delete restrict,
  add column if not exists description text;

alter table public.ebooks
  add column if not exists author text,
  add column if not exists learning_outcomes text[] not null default '{}';

alter table public.ebook_categories
  drop constraint if exists ebook_categories_name_key;

create unique index if not exists ebook_categories_root_name_uidx
  on public.ebook_categories (name)
  where parent_id is null;

create unique index if not exists ebook_categories_child_name_uidx
  on public.ebook_categories (parent_id, name)
  where parent_id is not null;

create index if not exists ebook_categories_parent_id_idx
  on public.ebook_categories(parent_id);

alter table public.ebooks
  drop constraint if exists ebooks_learning_outcomes_count_check;
alter table public.ebooks
  add constraint ebooks_learning_outcomes_count_check
  check (cardinality(learning_outcomes) <= 20);

create or replace function public.validate_ebook_category_parent()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.parent_id is null then
    return new;
  end if;

  if new.parent_id = new.id then
    raise exception 'An ebook category cannot be its own parent';
  end if;

  if exists (
    select 1
    from public.ebook_categories
    where id = new.parent_id
      and parent_id is not null
  ) then
    raise exception 'Ebook subcategories must have a main category as their parent';
  end if;

  if tg_op = 'UPDATE' then
    if old.parent_id is null
      and exists (
        select 1
        from public.ebook_categories
        where parent_id = new.id
      ) then
      raise exception 'A main category with subcategories cannot become a subcategory';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists ebook_categories_validate_parent on public.ebook_categories;
create trigger ebook_categories_validate_parent
  before insert or update of parent_id on public.ebook_categories
  for each row
  execute function public.validate_ebook_category_parent();

commit;
